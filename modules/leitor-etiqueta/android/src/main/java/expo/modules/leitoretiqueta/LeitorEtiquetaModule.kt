package expo.modules.leitoretiqueta

import android.net.Uri
import android.util.Log
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * Lê o texto de uma foto com o ML Kit e devolve cada linha com sua posição na imagem.
 * Aceita "file:///...", "content://..." ou um caminho simples.
 */
class LeitorEtiquetaModule : Module() {
  private val leitor by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

  override fun definition() = ModuleDefinition {
    Name("LeitorEtiqueta")

    AsyncFunction("lerTexto") { endereco: String, promise: Promise ->
      try {
        val context = appContext.reactContext ?: throw Exception("App não está pronto")
        val uri = if (endereco.contains("://")) Uri.parse(endereco) else Uri.fromFile(File(endereco))
        if (uri.scheme == "file") {
          val caminho = uri.path ?: ""
          if (!File(caminho).exists()) throw Exception("Foto não encontrada: $caminho")
        }
        val imagem = InputImage.fromFilePath(context, uri)
        leitor.process(imagem)
          .addOnSuccessListener { resultado ->
            val linhas = resultado.textBlocks.flatMap { bloco ->
              bloco.lines.mapNotNull { linha ->
                val r = linha.boundingBox ?: return@mapNotNull null
                mapOf(
                  "texto" to linha.text,
                  "x" to r.left,
                  "y" to r.top,
                  "largura" to r.width(),
                  "altura" to r.height()
                )
              }
            }
            promise.resolve(
              mapOf("largura" to imagem.width, "altura" to imagem.height, "linhas" to linhas)
            )
          }
          .addOnFailureListener { erro ->
            Log.e("LeitorEtiqueta", "Falha no ML Kit", erro)
            promise.reject(CodedException("ERRO_LEITURA", erro.message ?: "Falha na leitura", erro))
          }
      } catch (erro: Exception) {
        Log.e("LeitorEtiqueta", "Falha ao ler $endereco", erro)
        promise.reject(CodedException("ERRO_LEITURA", erro.message ?: "Falha na leitura", erro))
      }
    }
  }
}
