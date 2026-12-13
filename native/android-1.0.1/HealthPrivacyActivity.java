package br.com.forja.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;

/** System privacy rationale; no access to stored records, no external URL. */
public class HealthPrivacyActivity extends Activity {
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        new AlertDialog.Builder(this).setTitle("FORJA · Privacidade")
            .setMessage("O FORJA lê somente totais diários de passos do Health Connect, mediante sua autorização, para mostrar a atividade e auxiliar a avaliação do nível de atividade. Os registros permanecem no aparelho. Não escrevemos no Health Connect, não coletamos outras métricas de saúde e não enviamos passos a servidores. Você pode revogar a permissão nas configurações do Health Connect. Os valores já salvos permanecem no histórico local até sua decisão de excluí-los; backups exportados por você podem conter esses dados.")
            .setPositiveButton("Fechar",(dialog,which)->finish()).setOnCancelListener(dialog->finish()).show();
    }
}
