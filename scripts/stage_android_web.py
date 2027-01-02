"""Stage committed FORJA web assets for an Android proof of concept, without npm or network."""
import argparse
import hashlib
import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

# Explicit review boundary: never copy entire repo, even when a new file is tracked.
ROOT_ASSETS = set('''index.html styles.css muay.css sw.js manifest.webmanifest nutrition-prescription.json
activity.js app.js durable-store.js first-access.js first-access.css training-equipment.js training-proposal.js body-measures.js calendar.js cardio.js catalog-advice.js
catalog-recommendations.js catalog-session.js daily-routine.js notification-heroes.js notification-plan.js notification-settings.js data.js dose.js engine.js
evidence-library.js evolution-dashboard.js exercise-anatomy.js exercise-search.js flex.js focus.js free-workout.js
goal-planner.js health-import.js muay-visuals.js muay.js muscle-body.js muscle-history.js
muscle-map.js nutrition-balance.js nutrition-catalog.js nutrition-goals.js nutrition-photo-ui.js
nutrition-photo.js nutrition-plan-contract.js nutrition-prescription-data.js nutrition-presets.js nutrition-ui.js nutrition.js
performance-trends.js reminders.js share-sticker.js share-summary.js pr-engine.js plate-calculator.js muay-timer.js exercise-visuals.js training-balance.js training-sets.js
health-sessions.js health-session-review.js health-session-archive.js health-session-store.js
health-session-runtime.js health-weekly-training.js health-weekly-connection.js health-session-host.js
health-session-ui.js health-enrichment.js health-enrichment-ui.js consultive-planner.js consultive-onboarding.js consultive-coverage.js
consultive-history.js consultive-prescription.js consultive-ui.js unilateral-bootstrap.js
unilateral-storage.js unilateral-editor.js unilateral-workout-ui.js unilateral-workout.css
weekly-planner.js plan-store.js plan-templates.js firebase-config.js cloud-sync.js auth-ui.js coach-ui.js unilateral-sets.js unilateral-entry.js
icons/icon-192.png icons/icon-512.png'''.split())
ALLOWED = ROOT_ASSETS | {
    f'assets/brand/forja-hero-{pose}-{variant}.webp'
    for pose in ('boas-vindas', 'apresentacao', 'objetivo', 'experiencia', 'disponibilidade', 'equipamentos', 'escuta', 'celebracao')
    for variant in ('m', 'f')
} | {
    f'assets/brand/heroes/forja_hero_{name}.webp'
    for name in ('afro_f', 'afro_m', 'asiatica_f', 'asiatico_m', 'indigena_m', 'negra_amara_f', 'negra_zuri_f', 'negro_dante_m', 'parda_luana_f', 'pardo_rafael_m', 'pardo_thiago_m', 'ruiva_f')
} | {
    f'assets/muay/{name}-{phase}.webp'
    for name in ('adductors', 'leg-raise', 'reverse-lunge', 'rope-march', 'thoracic')
    for phase in ('start', 'end')
} | {
    f'assets/brand/forja-mascote-{name}.webp'
    for name in ('pr', 'pr-f', 'pr-dupla', 'alimentacao-m', 'convite-m', 'recuperacao-m', 'offline-f', 'alimentacao', 'convite', 'offline', 'recuperacao', 'muaythai', 'muaythai-f')
} | {
    'assets/brand/ui-drop-dark.png', 'assets/brand/ui-drop-light.png',
    'assets/brand/ui-historico-peso.png', 'assets/brand/ui-macros.png',
    'assets/brand/squad-motor-png/ui-modo-squad-dark.png',
    'assets/brand/squad-motor-png/ui-modo-squad-light.png',
    'assets/brand/squad-motor-png/ui-modo-squad-f-dark.png',
    'assets/brand/squad-motor-png/ui-modo-squad-f-light.png'
} | {
    f'assets/brand/ui-{name}.webp'
    for name in ('base-cientifica', 'calorias-metas', 'forca-exercicio', 'lembretes', 'mapa-muscular', 'meu-corpo', 'movimento-diario', 'rotina-diaria', 'sobre-privacidade', 'conta-nuvem', 'health-connect', 'perfil-objetivos', 'sincronizacao-automatica', 'sugestoes-treino', 'troca-exercicio', 'alivio-fadiga', 'equilibrio-muscular', 'cardio')
} | {
    f'assets/brand/ui-{name}-{theme}.webp'
    for name in (
        'meta-peso', 'identidade-visual', 'perfil-nutricional', 'referencia-profissional',
        'ajuste-manual', 'dados-backup', 'personal-coach', 'medicamento', 'suplemento',
        'lembrete-personalizado', 'notificacao-push', 'alarme-exato', 'exportar-csv',
        'exportar-ia', 'samsung-health-import', 'bioimpedancia', 'alerta-saude',
        'zona-perigo', 'guias-visuais',
        'base-cientifica', 'calorias-metas', 'forca-exercicio', 'lembretes', 'mapa-muscular',
        'meu-corpo', 'movimento-diario', 'rotina-diaria', 'sobre-privacidade', 'conta-nuvem',
        'health-connect', 'perfil-objetivos', 'sincronizacao-automatica', 'sugestoes-treino',
        'troca-exercicio', 'alivio-fadiga', 'equilibrio-muscular', 'cardio',
        'historico-peso', 'macros',
        'convidado-rapido', 'meta-isometria-tempo', 'modo-squad', 'modo-squad-f',
        'nivel-elastico-assistencia', 'qr-sala-squad', 'revisao-voluntaria',
        'serie-rest-pause', 'squad-lado-a-lado', 'squad-mesma-estacao'
    )
    for theme in ('dark', 'light')
} | {
    f'assets/exercises/{name}.webp'
    for name in (
        'forja_3d_agachamento', 'forja_3d_agachamento_start',
        'forja_3d_abdominal_infra', 'forja_3d_agachamento_sumo', 'forja_3d_barra_fixa',
        'forja_3d_encolhimento_trapezio', 'forja_3d_gluteo_coice_polia',
        'forja_3d_leg_press_linear', 'forja_3d_panturrilha_sentado',
        'forja_3d_paralelas_dips', 'forja_3d_remada_serrote', 'forja_3d_rosca_scott',
        'forja_3d_abdominal', 'forja_3d_abdominal_maquina', 'forja_3d_bulgaro',
        'forja_3d_cadeira_abdutora', 'forja_3d_cadeira_adutora', 'forja_3d_cadeira_extensora',
        'forja_3d_crossover_polia', 'forja_3d_crucifixo_inverso', 'forja_3d_desenvolvimento',
        'forja_3d_elevacao_lateral', 'forja_3d_hack_squat', 'forja_3d_leg_press_45',
        'forja_3d_mesa_flexora', 'forja_3d_panturrilha', 'forja_3d_prancha',
        'forja_3d_cardio_corrida', 'forja_3d_cardio_inclinada', 'forja_3d_cardio_bike', 'forja_3d_cardio_escada',
        'forja_3d_puxada_alta', 'forja_3d_remada_baixa_polia', 'forja_3d_remada_cavalinho',
        'forja_3d_remada_curvada', 'forja_3d_rosca_direta_halteres', 'forja_3d_rosca_martelo',
        'forja_3d_supino_inclinado_barra', 'forja_3d_supino_inclinado_halteres',
        'forja_3d_supino_inclinado_maquina', 'forja_3d_supino_reto_halteres',
        'forja_3d_supino_reto_maquina', 'forja_3d_triceps_corda',
        'forja_3d_triceps_testa', 'forja_3d_triceps_testa_polia', 'forja_3d_voador',
        'forja_3d_abducao_polia_start', 'forja_3d_abducao_polia_end',
        'forja_3d_aducao_polia_start', 'forja_3d_aducao_polia_end',
        'forja_3d_afundo_estatico', 'forja_3d_agachamento_goblet', 'forja_3d_agachamento_smith',
        'forja_3d_avanco_halteres_start', 'forja_3d_avanco_halteres_end',
        'forja_3d_extensao_lombar_45', 'forja_3d_extensao_lombar_horizontal',
        'forja_3d_flexora_em_pe', 'forja_3d_flexora_sentada', 'forja_3d_flexora_unilateral',
        'forja_3d_hip_thrust_maquina',
        'forja_3d_passada_lateral_start', 'forja_3d_passada_lateral_end',
        'forja_3d_pull_through_polia', 'forja_3d_step_up_baixo',
        'forja_3d_abdominal_bicicleta', 'forja_3d_abdominal_polia_start', 'forja_3d_abdominal_polia_end',
        'forja_3d_crucifixo_inverso_elastico', 'forja_3d_elevacao_y_inclinada',
        'forja_3d_face_pull', 'forja_3d_flexao_lateral_polia',
        'forja_3d_pullover_polia_start', 'forja_3d_pullover_polia_end',
        'forja_3d_puxada_unilateral_start', 'forja_3d_puxada_unilateral_end',
        'forja_3d_remada_articulada', 'forja_3d_rosca_inversa',
        'forja_3d_crucifixo_inclinado_halter_start', 'forja_3d_crucifixo_inclinado_halter_end',
        'forja_3d_elevacao_frontal_halteres_start', 'forja_3d_elevacao_frontal_halteres_end',
        'forja_3d_elevacao_frontal_polia_start', 'forja_3d_elevacao_frontal_polia_end',
        'forja_3d_pallof_press_start', 'forja_3d_pallof_press_end',
        'forja_3d_remada_alta_start', 'forja_3d_remada_alta_end',
        'forja_3d_remada_alta_polia_start', 'forja_3d_remada_alta_polia_end',
        'forja_3d_supino_canadense_start', 'forja_3d_supino_canadense_end',
        'forja_3d_triceps_coice_halter_start', 'forja_3d_triceps_coice_halter_end',
        'forja_3d_triceps_maquina_start', 'forja_3d_triceps_maquina_end',
        'forja_3d_triceps_unilateral_polia_start', 'forja_3d_triceps_unilateral_polia_end',
        'forja_3d_woodchop_polia_start', 'forja_3d_woodchop_polia_end',
        'forja_3d_muay_bloqueio', 'forja_3d_muay_chute', 'forja_3d_muay_chute_start',
        'forja_3d_muay_clinch', 'forja_3d_muay_cruzado', 'forja_3d_muay_cruzado_longo',
        'forja_3d_muay_cruzado_longo_start', 'forja_3d_muay_cruzado_start',
        'forja_3d_muay_gancho', 'forja_3d_muay_gancho_start', 'forja_3d_muay_guarda',
        'forja_3d_muay_jab', 'forja_3d_muay_joelhada', 'forja_3d_muay_saco',
        'forja_3d_muay_soco', 'forja_3d_muay_upper', 'forja_3d_muay_upper_start',
        'forja_3d_muay_warmup', 'forja_3d_muay_teep_start', 'forja_3d_muay_teep_end',
        'forja_3d_muay_footwork', 'forja_3d_muay_pivot', 'forja_3d_muay_single_leg',
        'forja_3d_muay_knee_hold', 'forja_3d_muay_calf_start', 'forja_3d_muay_calf_end',
        'forja_3d_muay_plank', 'forja_3d_muay_side_plank',
        'forja_3d_muay_dead_bug_start', 'forja_3d_muay_dead_bug_end',
        'forja_3d_muay_bird_dog_start', 'forja_3d_muay_bird_dog_end',
        'forja_3d_muay_hip_noventa_start', 'forja_3d_muay_hip_noventa_end',
        'forja_3d_muay_ankle_start', 'forja_3d_muay_ankle_end',
        'forja_3d_muay_bag_teep', 'forja_3d_muay_polichinelo_start', 'forja_3d_muay_polichinelo_end', 'forja_3d_muay_cooldown',
        'forja_3d_elevacao_pelvica',
        'forja_3d_stiff_end', 'forja_3d_stiff_start', 'forja_3d_supino',
        'forja_3d_supino_start', 'forja_3d_supino_top', 'forja_3d_terra_end', 'forja_3d_terra_start',
        'forja_3d_passada_reversa_start', 'forja_3d_passada_reversa_end',
        'forja_3d_sumo_maquina_start', 'forja_3d_sumo_maquina_end',
        'forja_3d_triceps_testa_polia_w_start', 'forja_3d_triceps_testa_polia_w_end',
        'forja_3d_triceps_testa_polia_corda_start', 'forja_3d_triceps_testa_polia_corda_end',
        'forja_3d_remada_peito_apoiado_start', 'forja_3d_remada_peito_apoiado_end',
        'forja_3d_crucifixo_inverso_banco_start', 'forja_3d_crucifixo_inverso_banco_end',
        'forja_3d_terra_romeno_halter_start', 'forja_3d_terra_romeno_halter_end',
        'forja_3d_ponte_gluteo_start', 'forja_3d_ponte_gluteo_end',
        'forja_3d_rosca_w_start', 'forja_3d_rosca_w_end',
        'forja_3d_crucifixo_inverso_polia_start', 'forja_3d_crucifixo_inverso_polia_end',
        'forja_3d_crucifixo_cabo_start', 'forja_3d_crucifixo_cabo_end',
        'forja_3d_abdominal_inverso_start', 'forja_3d_abdominal_inverso_end',
        'forja_3d_abdutora_inclinada_start', 'forja_3d_abdutora_inclinada_end',
        'forja_3d_elevacao_lateral_polia_start', 'forja_3d_elevacao_lateral_polia_end',
        'forja_3d_panturrilha_banco_start', 'forja_3d_panturrilha_banco_end',
        'forja_3d_elevacao_y_elastico_start', 'forja_3d_elevacao_y_elastico_end',
        'forja_3d_prancha_joelhos',
        'forja_3d_rosca_inclinada_halter_start', 'forja_3d_rosca_inclinada_halter_end',
        'forja_3d_rosca_polia_baixa_start', 'forja_3d_rosca_polia_baixa_end',
        'forja_3d_puxada_articulada',
        'forja_3d_pullover_maquina_start', 'forja_3d_pullover_maquina_end',
        'forja_3d_rosca_maquina_start', 'forja_3d_rosca_maquina_end',
        'forja_3d_supino_declinado_maquina',
        'forja_3d_mergulho_maquina_start', 'forja_3d_mergulho_maquina_end',
        'forja_3d_agachamento_pendulo_start', 'forja_3d_agachamento_pendulo_end',
        'forja_3d_belt_squat_start', 'forja_3d_belt_squat_end',
        'forja_3d_gluteo_coice_maquina_start', 'forja_3d_gluteo_coice_maquina_end',
        'forja_3d_extensao_lombar_maquina'
    )
} | {
    f'assets/muay/strikes/muay-{name}.webp'
    for name in ('agachamento', 'bloqueio', 'chute', 'cotovelo', 'cruzado', 'direto', 'jab', 'joelho', 'soco', 'teep', 'upper')
} | {
    f'assets/muay/subtabs/muay-sub-{name}.webp'
    for name in ('bag', 'balance', 'core', 'endurance', 'footwork', 'mechanics', 'mobility', 'posture')
} | {
    f'assets/muay/subtabs/muay-{name}-{theme}.webp'
    for name in ('lado-ambos', 'lado-esquerdo', 'lado-direito', 'soco', 'chute', 'joelho', 'agachamento', 'polichinelo')
    for theme in ('dark', 'light')
} | {'assets/muay/subtabs/muay-base-trocada.webp'} | {
    f'assets/foods/cat-{name}.webp'
    for name in ('bebidas', 'carboidratos', 'doces', 'frutas', 'gorduras', 'laticinios', 'paes-massas', 'peixes', 'proteinas', 'refeicoes', 'suplementos', 'vegetais')
}


def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *args], stderr=subprocess.PIPE)


def local_path(value):
    if not isinstance(value, str) or not value.startswith('./'):
        raise ValueError(f'Expected relative app asset: {value!r}')
    parsed = urlsplit(value)
    path = parsed.path[2:] or 'index.html'
    if parsed.scheme or parsed.netloc or path not in ALLOWED:
        raise ValueError(f'Asset outside reviewed allowlist: {value!r}')
    return path


def cache_paths(source, name):
    # Parse only the known literal-array declaration. Never execute service worker JS.
    pattern = rf'\bconst\s+{name}\s*=\s*\[([^\]]*)\]\s*;'
    matches = re.findall(pattern, source, re.S)
    if len(matches) != 1:
        raise ValueError(f'Expected one literal array: {name}')
    body = matches[0]
    tokens = re.findall(r'''(['"])([^'"\\\r\n]+)\1''', body)
    rest = re.sub(r'''(['"])([^'"\\\r\n]+)\1''', '', body)
    if not tokens or re.search(r'[^\s,]', rest):
        raise ValueError(f'Nonliteral or empty asset list: {name}')
    return {local_path(value) for _, value in tokens}


class PageAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'script' and 'src' in attrs:
            self.paths.add(local_path(attrs['src']))
        if tag == 'link' and 'href' in attrs:
            self.paths.add(local_path(attrs['href']))
        if tag in ('img', 'source', 'video', 'audio', 'iframe') and 'src' in attrs:
            self.paths.add(local_path(attrs['src']))


def stage(repo, ref, out):
    """Use only committed, regular blobs from one pinned revision; refuse overwrite."""
    repo, out = Path(repo).resolve(), Path(out).resolve()
    if out.exists():
        raise ValueError('Output already exists; choose a new directory')
    sha = git(repo, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}').decode().strip()
    tree = {}
    for entry in git(repo, 'ls-tree', '-r', '-z', sha).split(b'\0'):
        if not entry:
            continue
        meta, path = entry.split(b'\t', 1)
        mode, kind, blob = meta.decode().split()
        tree[path.decode()] = (mode, kind, blob)

    def read(path):
        entry = tree.get(path)
        if not entry or entry[0] not in ('100644', '100755') or entry[1] != 'blob':
            raise ValueError(f'Missing or nonregular committed asset: {path}')
        return git(repo, 'cat-file', 'blob', entry[2])

    sw = read('sw.js').decode('utf-8')
    paths = cache_paths(sw, 'APP_FILES') | cache_paths(sw, 'VISUAL_FILES') | {'sw.js'}
    page = PageAssets()
    page.feed(read('index.html').decode('utf-8'))
    manifest = json.loads(read('manifest.webmanifest'))
    referenced = page.paths | {local_path(icon['src']) for icon in manifest['icons']}
    if not referenced <= paths or not {'index.html', 'app.js', 'styles.css', 'manifest.webmanifest'} <= paths:
        raise ValueError('Offline list does not cover the app entry point and referenced assets')
    # Read and validate all inputs before creating any output directory.
    blobs = {path: read(path) for path in sorted(paths)}
    records = [{'path': p, 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()} for p, b in blobs.items()]
    out.mkdir(parents=True, exist_ok=False)
    web = out / 'www'
    for path, data in blobs.items():
        target = web / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    report = {'commit': sha, 'files': records, 'bytes': sum(r['bytes'] for r in records),
              'status': 'staging-only', 'nativeRuntimeValidated': False}
    (out / 'bundle-manifest.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', default='.')
    parser.add_argument('--ref', required=True)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    report = stage(args.repo, args.ref, args.out)
    print(f"Staged {len(report['files'])} committed files at {report['commit']} (no APK built)")
