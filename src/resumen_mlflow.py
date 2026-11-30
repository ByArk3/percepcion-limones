"""Resumen del mlflow.db en texto (secciones 8.2 y 8.3), para no depender de la interfaz web.

Saca:
  - comparación de las corridas de entrenamiento: parámetros, métricas de prueba, mejor F1 de validación y en qué época;
  - F1 de validación por época de cada corrida (lo que muestra el gráfico "Compare" de la interfaz);
  - el modelo registrado: nombre, versiones, alias, tags y de qué corrida sale.

Uso (PowerShell, en la carpeta del repositorio, con la imagen limon-spark:1.0 que trae mlflow 3.18):
  docker run --rm -v "${PWD}:/repo" -v "D:\\Proyectos\\percepcion-limones\\resultados_colab_16nov:/colab" -w /repo `
      -e GIT_PYTHON_REFRESH=quiet limon-spark:1.0 python src/resumen_mlflow.py --mlflow-db /colab/mlflow.db
Deja resultados_mlflow/resumen_mlflow.md.
"""
import argparse
import os
from pathlib import Path


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--mlflow-db", required=True)
    ap.add_argument("--experimento", default="limon_madurez")
    ap.add_argument("--modelo", default="limon-madurez")
    ap.add_argument("--salida", default="resultados_mlflow")
    a = ap.parse_args()

    import mlflow
    from mlflow.tracking import MlflowClient
    mlflow.set_tracking_uri("sqlite:///" + Path(a.mlflow_db).resolve().as_posix())
    cli = MlflowClient()
    L = []

    exp = cli.get_experiment_by_name(a.experimento)
    corridas = [r for r in cli.search_runs([exp.experiment_id], order_by=["attributes.start_time ASC"])
                if r.data.tags.get("mlflow.runName", "").startswith("resnet18_")]
    L += [f"# Resumen de MLflow ({os.path.basename(a.mlflow_db)})", "",
          f"## 1. Comparación de corridas · experimento `{a.experimento}` (sección 8.2)", "",
          "| Corrida | Variante | Semilla | Épocas | lr | Lote | Mejor F1 val (época) | test exactitud | test F1 macro "
          "| test recall Maduro | test precisión Maduro | test FP Maduro | Duración (s) |",
          "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    historias = {}
    for r in corridas:
        p, m = r.data.params, r.data.metrics
        hist = cli.get_metric_history(r.info.run_id, "f1_val")
        hist = sorted(hist, key=lambda x: x.step)
        historias[r.data.tags["mlflow.runName"]] = hist
        mejor = max(hist, key=lambda x: x.value) if hist else None
        dur = (r.info.end_time - r.info.start_time) / 1000 if r.info.end_time else float("nan")
        L.append(f"| {r.data.tags['mlflow.runName']} | {p.get('variante')} | {p.get('seed')} | {p.get('epocas')} | "
                 f"{p.get('lr')} | {p.get('batch')} | "
                 + (f"{mejor.value:.4f} ({mejor.step})" if mejor else "-") + " | "
                 + " | ".join(f"{m.get('test_' + k, float('nan')):.4f}" for k in
                              ("exactitud", "f1_macro", "recall_maduro", "precision_maduro", "fp_maduro"))
                 + f" | {dur:.1f} |")
    tags = corridas[0].data.tags if corridas else {}
    L += ["", f"Tags de las corridas: integrante = {tags.get('integrante', '-')}, commit_notebook = "
              f"{tags.get('commit_notebook', '-')}, entorno = {tags.get('entorno', '-')}.", ""]

    L += ["## 2. F1 de validación por época (curvas que compara la interfaz)", ""]
    nombres = list(historias)
    pasos = sorted({h.step for v in historias.values() for h in v})
    L += ["| Época | " + " | ".join(nombres) + " |", "|---|" + "---|" * len(nombres)]
    for s in pasos:
        L.append(f"| {s} | " + " | ".join(next((f"{h.value:.3f}" for h in historias[n] if h.step == s), "-")
                                         for n in nombres) + " |")
    L.append("")

    L += [f"## 3. Modelo registrado `{a.modelo}` (sección 8.3)", ""]
    try:
        rm = cli.get_registered_model(a.modelo)
        L += [f"- Descripción: {rm.description}",
              f"- Alias: " + (", ".join(f"`{k}` -> versión {v}" for k, v in (rm.aliases or {}).items()) or "ninguno"), ""]
        for v in sorted(cli.search_model_versions(f"name='{a.modelo}'"), key=lambda x: int(x.version)):
            L += [f"### Versión {v.version}", "",
                  f"- Creada: {v.creation_timestamp} (ms) | corrida de registro: `{v.run_id}`",
                  f"- Fuente: `{v.source}`",
                  f"- Descripción: {v.description}"]
            L += [f"- Tag `{k}`: {val}" for k, val in sorted(v.tags.items())]
            L.append("")
    except Exception as e:
        L += [f"No hay modelo registrado con ese nombre ({type(e).__name__}). Corre antes src/registrar_modelo.py.", ""]

    os.makedirs(a.salida, exist_ok=True)
    ruta = os.path.join(a.salida, "resumen_mlflow.md")
    open(ruta, "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("\n".join(L))
    print(f"\nGuardado en {ruta}")


if __name__ == "__main__":
    main()
