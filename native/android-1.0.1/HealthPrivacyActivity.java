package br.com.forja.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;

/** System privacy rationale; no access to stored records, no external URL. */
public class HealthPrivacyActivity extends Activity {
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        new AlertDialog.Builder(this).setTitle("FORJA · Privacidade")
            .setMessage("O FORJA lê passos, peso, gordura corporal, metabolismo basal e sessões de sono do Health Connect, somente conforme as permissões que você conceder. Usa essas leituras para apresentar atividade, evolução corporal e sono. Os registros ficam no aparelho. Não escrevemos no Health Connect, não solicitamos acesso a outras métricas e não enviamos registros a servidores. Você pode revogar as permissões nas configurações do Health Connect; isso não apaga o histórico já salvo. Backups e arquivos de análise que você exportar podem incluir esses dados. Compartilhe-os apenas por decisão própria.")
            .setPositiveButton("Fechar",(dialog,which)->finish()).setOnCancelListener(dialog->finish()).show();
    }
}
