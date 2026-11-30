# Resumen de MLflow (mlflow.db)

## 1. Comparación de corridas · experimento `limon_madurez` (sección 8.2)

| Corrida | Variante | Semilla | Épocas | lr | Lote | Mejor F1 val (época) | test exactitud | test F1 macro | test recall Maduro | test precisión Maduro | test FP Maduro | Duración (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| resnet18_corregida_s42 | corregida | 42 | 30 | 0.0001 | 16 | 1.0000 (6) | 0.8857 | 0.8571 | 0.9286 | 0.9286 | 0.0476 | 35.6 |
| resnet18_corregida_s7 | corregida | 7 | 30 | 0.0001 | 16 | 0.9206 (5) | 0.8857 | 0.8571 | 1.0000 | 1.0000 | 0.0000 | 32.3 |
| resnet18_corregida_s123 | corregida | 123 | 30 | 0.0001 | 16 | 1.0000 (5) | 0.9143 | 0.8963 | 1.0000 | 1.0000 | 0.0000 | 32.3 |
| resnet18_cruda_s42 | cruda | 42 | 30 | 0.0001 | 16 | 1.0000 (6) | 0.8571 | 0.8280 | 0.9286 | 0.9286 | 0.0476 | 32.7 |
| resnet18_clahe_s42 | clahe | 42 | 30 | 0.0001 | 16 | 0.9644 (6) | 0.8857 | 0.8571 | 1.0000 | 1.0000 | 0.0000 | 32.0 |

Tags de las corridas: integrante = Franco Marquez, commit_notebook = 44b7ddf, entorno = Google Colab, GPU Tesla T4.

## 2. F1 de validación por época (curvas que compara la interfaz)

| Época | resnet18_corregida_s42 | resnet18_corregida_s7 | resnet18_corregida_s123 | resnet18_cruda_s42 | resnet18_clahe_s42 |
|---|---|---|---|---|---|
| 1 | 0.700 | 0.821 | 0.817 | 0.708 | 0.691 |
| 2 | 0.877 | 0.875 | 0.822 | 0.922 | 0.819 |
| 3 | 0.875 | 0.875 | 0.875 | 0.875 | 0.875 |
| 4 | 0.842 | 0.875 | 0.965 | 0.887 | 0.962 |
| 5 | 0.965 | 0.921 | 1.000 | 0.887 | 0.895 |
| 6 | 1.000 | 0.921 | 1.000 | 1.000 | 0.964 |
| 7 | 0.875 | 0.761 | 0.962 | 0.875 | 0.921 |
| 8 | 0.874 | 0.875 | 0.962 | 0.874 | 0.921 |
| 9 | 0.875 | 0.822 | 0.962 | 0.875 | 0.875 |
| 10 | 0.921 | 0.875 | 0.962 | 0.921 | 0.921 |
| 11 | 0.921 | 0.875 | 0.921 | 0.962 | 0.928 |
| 12 | 0.921 | 0.875 | 0.921 | 0.921 | 0.887 |
| 13 | 0.875 | 0.875 | 0.875 | 0.875 | 0.921 |
| 14 | 0.875 | 0.875 | 0.875 | 0.875 | 0.921 |
| 15 | 0.874 | 0.822 | 0.875 | 0.874 | 0.875 |
| 16 | 0.875 | 0.875 | 0.875 | 0.875 | 0.875 |
| 17 | 0.875 | 0.875 | 0.875 | 0.875 | 0.875 |
| 18 | 0.875 | 0.875 | 0.875 | 0.875 | 0.875 |
| 19 | 0.875 | 0.875 | 0.875 | 0.875 | 0.875 |
| 20 | 0.874 | 0.875 | 0.875 | 0.874 | 0.875 |
| 21 | 0.874 | 0.875 | 0.921 | 0.874 | 0.875 |
| 22 | 0.874 | 0.875 | 0.921 | 0.874 | 0.875 |
| 23 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |
| 24 | 0.874 | 0.875 | 0.921 | 0.874 | 0.875 |
| 25 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |
| 26 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |
| 27 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |
| 28 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |
| 29 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |
| 30 | 0.874 | 0.875 | 0.921 | 0.874 | 0.874 |

## 3. Modelo registrado `limon-madurez` (sección 8.3)

- Descripción: ResNet18 TorchScript que clasifica la madurez del limón sutil (verde, pintón, maduro). Grupo 3, UPAO.
- Alias: `candidato` -> versión 1

### Versión 1

- Creada: 1796014096178 (ms) | corrida de registro: `22e3fb64212a4c8786985112c859445a`
- Fuente: `file:///colab/mlruns_registro/22e3fb64212a4c8786985112c859445a/artifacts/modelo`
- Descripción: Semilla 42, 30 épocas, Google Colab, GPU Tesla T4.
- Tag `criterio`: 7 metas y p95 < 150 ms en el contenedor
- Tag `latencia_p95_ms`: 315.2
- Tag `metas_cumplidas`: 6/7
- Tag `motivo`: F1 Pintón 0.743 ± 0.049 (meta >= 0.75); latencia p95 315.2 ms (meta < 150 ms)
- Tag `sha256`: 8eec3d12ef05ec3286157fe2f8174f82b3b2d4ca237348b3576658e77dbf62ef

