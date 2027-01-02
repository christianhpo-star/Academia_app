"""One-way public code mirror. Never copy working files or private commits upstream."""
import subprocess
import sys
import shlex
import re
from pathlib import Path

PUBLIC = 'christianhpo-star/Academia_app'
PRIVATE = 'christianhpo-star/Forja_privado'
DATA = 'dados-privados'


def git(*args):
    return subprocess.check_output(['git', *args], text=True, encoding='utf-8').strip()


def require(ok, message):
    if not ok:
        raise SystemExit('FORJA: ' + message)


def destination(url):
    for remote, repo in [('origin', PUBLIC), ('privado', PRIVATE)]:
        if url.removesuffix('.git') in ('https://github.com/'+repo, 'git@github.com:'+repo):
            return remote
    raise SystemExit('FORJA: destino desconhecido. Revise a URL do remoto.')


def sensitive(path):
    path = Path(path.lower())
    return (bool({'private-data','dados-privados','backups','.firebase'} & set(path.parts))
            or path.suffix in {'.jks','.keystore','.p12','.pem','.apk','.aab','.idsig'}
            or path.name.startswith(('.env','serviceaccount','forja-backup-'))
            or 'firebase-adminsdk' in path.name)


def is_data(name):
    return name.split('/')[0] in (DATA, 'private-data')


def tip(remote, branch):
    ref = 'refs/heads/' + branch
    rows = git('ls-remote','--heads',remote,ref).splitlines()
    return next((line.split()[0] for line in rows if line.split()[1] == ref), None)


def guard(url, updates):
    remote = destination(url)
    for line in updates:
        local, sha, ref, old = line.split()
        branch = ref.removeprefix('refs/heads/')
        if not sha.strip('0'):
            require(branch != 'main', 'Exclusão da main bloqueada.')
            continue
        if remote == 'privado' and ref.startswith('refs/heads/dados-privados/'):
            files = git('ls-tree','-r','--name-only',sha).splitlines()
            history = git('-c','core.quotePath=false','log','--format=','--name-only','--no-renames','-m','--root',sha).splitlines()
            require(files and all(f.startswith('dados-privados/') and not sensitive(f.removeprefix('dados-privados/'))
                                  for f in history if f),
                    'Use uma branch órfã apenas com dados-privados/ e sem credenciais.')
            continue
        require(not is_data(branch) and not is_data(local.removeprefix('refs/heads/')),
                'Dados de teste restritos ao privado.')
        if remote == 'privado':
            require(destination(git('remote','get-url','origin'))=='origin','Confira a origem pública.')
            if old.strip('0'):
                require(subprocess.run(['git','merge-base','--is-ancestor',old,sha]).returncode==0,
                        'Não substitua o histórico do espelho privado.')
            require(ref.startswith('refs/heads/') and tip('origin', branch) == sha,
                    'Código privado deve espelhar o mesmo SHA da mesma branch pública.')
        else:
            require(branch != 'main', 'Use PR com verify para atualizar main.')
            paths = git('-c','core.quotePath=false','log','--format=','--name-only','--no-renames','-m','--root',
                        sha,'--not','--remotes=origin').splitlines()
            paths += git('-c','core.quotePath=false','ls-tree','-r','--name-only',sha).splitlines()
            require(not any(map(sensitive,paths)), 'Arquivo restrito no histórico de envio.')


def sync(write):
    for remote in ('origin','privado'):
        for flag in ([],['--push']):
            urls = git('remote','get-url',*flag,'--all',remote).splitlines()
            require(len(urls)==1 and destination(urls[0])==remote,'Revise os remotos.')
    current = git('branch','--show-current')
    require(current and not is_data(current),'Execute na área de código.')
    dirty = git('status','--porcelain')
    mismatch = False
    for branch in dict.fromkeys(['main',current]):
        public = tip('origin',branch)
        require(public, 'Branch ainda ausente no público: '+branch)
        local = git('rev-parse','refs/heads/'+branch)
        private = tip('privado',branch)
        if write and private != public:
            git('fetch','--no-tags','origin','refs/heads/'+branch)
            git('push','privado',public+':refs/heads/'+branch)
            private = tip('privado',branch)
        print(branch,'local',local[:12],'publico',public[:12],'privado',(private or '-')[:12])
        mismatch |= not (local == public == private)
    require(not mismatch,'Versões divergentes. Confira os commits antes de integrar.')
    require(not dirty,'Há alterações locais fora da versão publicada no Git.')


def install():
    hooks = Path(git('rev-parse','--git-common-dir')).resolve() / 'hooks'
    hooks.mkdir(exist_ok=True)
    hook = hooks / 'pre-push'
    require(subprocess.run(['git','config','--get','core.hooksPath'],stdout=subprocess.DEVNULL).returncode==1,
            'Revise o core.hooksPath existente antes de instalar.')
    require(not hook.exists() or '# FORJA sync' in hook.read_text(), 'Já existe outro pre-push.')
    (hooks/'forja_sync.py').write_bytes(Path(__file__).read_bytes())
    python = shlex.quote(Path(sys.executable).as_posix())
    hook.write_bytes(('#!/bin/sh\n# FORJA sync\nexec '+python+' "$(dirname "$0")/forja_sync.py" guard "$@"\n').encode())
    hook.chmod(0o755)


def policy():
    folder = Path('.github/workflows')
    files = list(folder.glob('*.yml')) + list(folder.glob('*.yaml'))
    require(files, 'Nenhum workflow encontrado.')
    for file in files:
        body = file.read_text(encoding='utf-8').partition('\njobs:\n')[2]
        jobs = re.split(r'^  [\w-]+:\s*$',body,flags=re.M)[1:]
        require(jobs, 'Revise a estrutura de '+file.name)
        for job in jobs:
            condition = next((line for line in job.splitlines() if line.startswith('    if:')), '')
            expression = condition.removeprefix('    if:').strip().removeprefix('${{').removesuffix('}}').strip()
            prefix = "github.repository == '"+PUBLIC+"' && github.event.repository.private == false"
            require(expression == prefix or (expression.startswith(prefix+' && ')
                    and '||' not in re.sub(r'\([^()]*\)', '', expression)),
                    'Job sem restrição pública em '+file.name)
    print('PASS',len(files),'workflows com restrição pública')


if __name__=='__main__':
    if sys.argv[1:2]==['guard']:
        guard(sys.argv[3],sys.stdin)
    elif sys.argv[1:]==['install']:
        install()
    elif sys.argv[1:]==['policy']:
        policy()
    elif sys.argv[1:] in (['check'],['mirror']):
        sync(sys.argv[1]=='mirror')
    else:
        raise SystemExit('Uso: python scripts/forja_sync.py install|check|mirror')
