# Madurez del limón sutil · Grupo 3

Proyecto de Percepción Computacional (ISIA-111, UPAO, 2026-II). Clasifica fotos de limón sutil (*Citrus aurantifolia*)
en **verde**, **pintón** o **maduro** según el porcentaje de cáscara amarilla (verde < 10 %, pintón 10-30 %,
maduro > 30 %; NTP 011.006 y criterio del equipo). Solo limón sutil; no detecta defectos ni otras especies.

## Arquitectura

```mermaid
flowchart LR
    A["Fotos de los celulares"] --> L["Data lake<br/>lote= / celular= / clase="]
    L --> SP["Spark binaryFile<br/>+ mapInPandas (ResNet18)"]
    SP --> PQ["Parquet<br/>por predicción"]
    PQ --> BE
    U["Usuario"] --> FE["frontend<br/>nginx + HTML/JS"]
    FE --> BE["backend<br/>FastAPI + PyTorch CPU"]
    BE --> DB[("PostgreSQL")]
    M["modelo/<br/>ResNet18 TorchScript"] --> SP
    M --> BE
    MF["MLflow<br/>corridas + registro"] -. "sha256" .- M
```

Todo corre en contenedores Docker. El modelo se entrenó en Google Colab (GPU Tesla T4) y la inferencia corre en CPU.

**Informe final:** `docs/informe/Informe_final_Grupo3.pdf` (y la versión Word en la misma carpeta).

## Resultados principales

| Parte | Resultado | Meta | ¿Cumple? |
|---|---|---|---|
| ResNet18 en prueba (35 fotos, 3 semillas) | exactitud 0.895 ± 0.016, F1 macro 0.870 ± 0.023, recall Maduro 0.976 ± 0.041 | 7 metas (sección 3.3) | 6 de 7 (falla F1 Pintón 0.743) |
| H1: ResNet18 vs mejor clásico (SVM espectral, F1 0.897) | F1 0.870 | F1 ≥ 0.949 y recall Maduro ≥ 0.90 | No |
| Spark (1,000 fotos, PC de 4 núcleos físicos) | speedup 3.22× con 8 particiones; mismas predicciones que el secuencial | — (solo dato) | — |
| H2: tiempo por foto de 100 a 1,000 fotos | −28.3 % (+5.6 % de 500 a 1,000) | \|variación\| < 15 % | No |
| API en el contenedor (200 llamadas) | mediana 272.1 ms, p95 315.2 ms; el modelo solo 31.9 ms | mediana < 150 ms | No |
| Modelo registrado en MLflow | `limon-madurez` v1, alias `candidato` | 7 metas y p95 < 150 ms para `produccion` | — |

## Estructura del repositorio

```
percepcion-limones/
├── README.md                       este archivo
├── requirements.txt                versiones exactas de la corrida final (Colab, 16-nov-2026)
├── docker-compose.yml              servicio: frontend + backend + PostgreSQL
├── .env.ejemplo                    clave local de PostgreSQL (copiar a .env; el .env no se sube)
├── data/README.md                  cómo obtener las fotos (no están en el repositorio)
├── docs/
│   ├── informe/                    informe final (Word y PDF)
│   ├── PROYECTO_LIMONES.md         resumen completo del proyecto (decisiones, cifras y código)
│   ├── resultados_para_informe.md  todas las cifras reales y cómo interpretarlas
│   ├── GUIA_MODELO_COLAB_A_PC.md   guía usada para pasar el modelo de Colab a la PC
│   └── pendientes.md               estado final y checklist de la exposición
├── notebooks/                      entrenamiento y evaluación (secciones 4 a 6) + corrida con salidas del 16-nov
├── src/                            el mismo proceso del notebook como scripts
│   ├── comun.py, metricas.py       parámetros acordados (semillas, metas, umbral H < 27) y métricas
│   ├── datos/                      inventario y duplicados, limpieza, partición 70/15/15
│   ├── modelos/                    ResNet18 (layer4 + fc), Dataset y predicción
│   ├── entrenar.py, evaluar.py     entrenamiento (3 semillas) y evaluación sobre la prueba
│   ├── perfilar_entrenamiento.py   sección 5.5: carga de lotes vs cómputo
│   ├── registrar_modelo.py         secciones 8.2 y 8.3: tags y Model Registry de MLflow
│   ├── resumen_mlflow.py           secciones 8.2 y 8.3: comparación de corridas en texto
│   └── huella.py                   sección 9.2: energía y CO2
├── modelo/                         modelo_info.json, preprocesamiento.py (el .pt va en la Release modelo-v1)
├── pipeline/                       sección 7: pipeline batch en Spark (Docker)
├── servicio/                       sección 8.1: backend (API), frontend (web) y base de datos
├── pruebas/                        latencia (mediana y p95), fotos nuevas y capturas (web y MLflow)
├── resultados_spark/               resultados reales de Spark (PC, 16-nov)
├── resultados_servicio/            resultados reales del servicio (tamaños, curl, latencia)
├── resultados_mlflow/              registro del modelo y comparación de corridas (30-nov)
├── resultados_perfil/              perfil del entrenamiento, sección 5.5 (28-nov)
└── CLAUDE.md                       guía de trabajo del equipo
```

## Inicio rápido (Windows, PowerShell, Docker Desktop)

```powershell
git clone https://github.com/ByArk3/percepcion-limones.git
cd percepcion-limones
Invoke-WebRequest -Uri https://github.com/ByArk3/percepcion-limones/releases/download/modelo-v1/resnet18_limon.pt -OutFile modelo\resnet18_limon.pt
Get-FileHash modelo\resnet18_limon.pt -Algorithm SHA256
```

El SHA-256 tiene que ser `8eec3d12ef05ec3286157fe2f8174f82b3b2d4ca237348b3576658e77dbf62ef`.

| Qué | Comando | Detalle |
|---|---|---|
| Página web + API + base de datos | `docker compose up -d --build`; abrir http://localhost:7000 (si falta el `.pt`, el backend lo baja de la Release y revisa el SHA-256) | `servicio/README.md` |
| Pipeline de Spark (lotes) | `powershell -ExecutionPolicy Bypass -File .\pipeline\correr_todo.ps1` | `pipeline/README.md` |
| Entrenamiento (notebook) | `notebooks/Grupo3_limones_drive_Colab.ipynb` en Colab con GPU T4, "Ejecutar todas" | resultados en `resultados.zip` |
| Entrenamiento (scripts) | `python -m src.entrenar --fotos <carpeta de fotos>` | ver "Reproducibilidad" |

## Reproducibilidad (sección 8.4)

### Semillas y partición

- Partición 70/15/15 estratificada por clase, `random_state=42` (`src/datos/particion.py`, celda 6.1 del notebook).
- Entrenamiento con 3 semillas: 42, 7 y 123 (`fijar_semilla` fija `random`, NumPy y PyTorch, incluida CUDA).
  El modelo desplegado es el de la semilla 42 (mejor época según F1 macro de validación).
- Spark y la API no tienen azar: dan las mismas probabilidades para la misma foto (diferencias menores a 1e-6).

### Versiones

| Etapa | Versiones exactas |
|---|---|
| Entrenamiento | `requirements.txt` (Python 3.13.16, PyTorch 2.14.1+cu130, torchvision 0.29.1, Colab, GPU T4) |
| Spark | `pipeline/requirements.txt` + `pipeline/Dockerfile` (Python 3.11.18, OpenJDK 17, PySpark 4.0.1, PyTorch 2.15.0+cpu) |
| Servicio | `servicio/backend/requirements.txt` + Dockerfiles (FastAPI 0.163.1, PostgreSQL 17.6, nginx 1.28.0) |

### Comandos para reproducir el entrenamiento y la evaluación

Con las fotos descargadas (ver `data/README.md`) y desde la raíz del repositorio:

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install torch==2.14.1 torchvision==0.29.1 --index-url https://download.pytorch.org/whl/cpu   # solo si no hay GPU
pip install -r requirements.txt
python -m src.entrenar --fotos D:\Proyectos\percepcion-limones\dataset_limon_sutil\etiquetado_final_agregarfotos --salida resultados_src
python -m src.evaluar  --fotos D:\Proyectos\percepcion-limones\dataset_limon_sutil\etiquetado_final_agregarfotos --modelo modelo --salida resultados_src
```

- `src.entrenar` repite el proceso del notebook: limpieza, partición, ResNet18, 30 épocas y 3 semillas. Deja las tablas
  en `resultados_src/tablas/`, el modelo en `resultados_src/modelo/` (nunca sobrescribe `modelo/`) y las corridas en
  `resultados_src/mlflow.db`. En CPU tarda bastante más que en Colab. Para una prueba rápida, agregar `--epocas 2 --semillas 42`.
- `src.evaluar` evalúa el modelo publicado (`modelo/`) sobre la misma partición de prueba (35 fotos).
- **Las cifras del informe salen de la corrida del notebook del 16-nov** (`notebooks/Grupo3_limones_drive_Colab_ejecutado_16nov.ipynb`).
  Los scripts sirven para que un tercero repita el proceso; su resultado puede variar un poco (ver abajo).

### Fuentes de no determinismo (medidas, no supuestas)

| Fuente | Evidencia real | Impacto |
|---|---|---|
| Operaciones de cuDNN no deterministas en GPU y orden de lectura de archivos | Mismo código y misma GPU T4: 13-nov vs 16-nov. Recall Maduro de la semilla 42 pasó de 14/14 a 13/14; el baseline HOG+SVM pasó de F1 0.680 a 0.703. Entre ambas solo se renombraron fotos de Franco | ± 1 foto de prueba (1 foto = 2.9 puntos de exactitud con 35 fotos) |
| CPU vs GPU | 04-nov en la PC (CPU, 204 fotos) F1 0.909 ± 0.025 vs Colab 21-oct (GPU) 0.879 ± 0.058, con la misma semilla | dentro de la variación entre semillas |
| Pocas fotos de prueba | 35 fotos; intervalo de Wilson del recall Maduro (semilla 42): 13/14 = 0.929 [0.69, 0.99] | las diferencias menores a ~3 puntos no son concluyentes |

## MLflow: comparación de corridas y registro del modelo (secciones 8.2 y 8.3)

Datos sacados del `mlflow.db` de la corrida final (Colab, 16-nov) con `src/registrar_modelo.py` y
`src/resumen_mlflow.py` (30-nov). Detalle completo, incluido el F1 de validación época por época:
`resultados_mlflow/resumen_mlflow.md` y `resultados_mlflow/registro_modelo.txt`.

**Comparación de corridas (experimento `limon_madurez`, 30 épocas, lr 1e-4, lote 16):**

| Corrida | Entrada | Semilla | Mejor F1 val (época) | Exactitud | F1 macro | Recall Maduro | Precisión Maduro | FP Maduro |
|---|---|---|---|---|---|---|---|---|
| resnet18_corregida_s42 | corregida | 42 | 1.000 (6) | 0.886 | 0.857 | 0.929 | 0.929 | 0.048 |
| resnet18_corregida_s7 | corregida | 7 | 0.921 (5) | 0.886 | 0.857 | 1.000 | 1.000 | 0.000 |
| resnet18_corregida_s123 | corregida | 123 | 1.000 (5) | 0.914 | 0.896 | 1.000 | 1.000 | 0.000 |
| resnet18_cruda_s42 | sin corrección | 42 | 1.000 (6) | 0.857 | 0.828 | 0.929 | 0.929 | 0.048 |
| resnet18_clahe_s42 | corregida + CLAHE | 42 | 0.964 (6) | 0.886 | 0.857 | 1.000 | 1.000 | 0.000 |

Capturas de la interfaz: `pruebas/capturas/mlflow_comparacion_grafico.png`, `mlflow_comparacion_metricas.png` y
`mlflow_modelo_registrado.png`. Métricas de prueba (35 fotos). Tags: integrante Franco Marquez, commit del notebook `44b7ddf`, entorno Google Colab GPU Tesla T4.

**Por qué esta configuración final:**
- Entrada "corregida": con la semilla 42 da el mismo F1 que CLAHE (0.857) y más que sin corrección (0.828), con un paso
  menos de preprocesamiento que CLAHE. Con 35 fotos de prueba la diferencia es de ~1 foto.
- Modelo desplegado: semilla 42, la época con mejor F1 de validación (época 6). En las 5 corridas el mejor F1 de
  validación aparece entre las épocas 5 y 6 y después baja y se estabiliza (~0.87-0.92); por eso se guarda la mejor
  época y no la última. La validación tiene solo 34 fotos, así que un F1 de validación de 1.000 no garantiza lo mismo
  en prueba.

**Modelo registrado (Model Registry):**

| Campo | Valor |
|---|---|
| Nombre | `limon-madurez` |
| Versión | 1 |
| Estado (alias) | **`candidato`** |
| SHA-256 | `8eec3d12ef05ec3286157fe2f8174f82b3b2d4ca237348b3576658e77dbf62ef` |
| Criterio de promoción a `produccion` | cumplir las 7 metas **y** latencia p95 < 150 ms en el contenedor |
| Por qué no se promueve | F1 Pintón 0.743 ± 0.049 (meta ≥ 0.75) y latencia p95 315.2 ms (meta < 150 ms); metas 6/7 |
| Cómo sabe el servicio qué versión usa | el backend devuelve el `sha256` en `/health` y en cada `/predict`, y cada fila de PostgreSQL lo guarda; es el mismo tag de la versión 1 |

## Estado

| Parte | Sección | Estado |
|---|---|---|
| Entrenamiento y evaluación (Colab, 16-nov) | 4 a 6 | Hecho |
| Escalamiento del entrenamiento | 5.5 | Hecho el 28-nov (CPU, 28 fotos reales): carga de lotes ~5 % del tiempo, limitado por cómputo (`resultados_perfil/`) |
| Pipeline de Spark en Docker | 7 | Hecho en la PC el 16-nov |
| Servicio (web + API + PostgreSQL) | 8.1 | Funcionando en la PC; latencia mediana 272.1 ms / p95 315.2 ms (meta 150 ms: no cumple; el modelo tarda 31.9 ms). Capturas en `pruebas/capturas/`; fotos nuevas en vivo en la exposición |
| MLflow: comparación y registro | 8.2, 8.3 | Hecho el 30-nov: `limon-madurez` v1, alias `candidato` (ver arriba y `resultados_mlflow/`) |
| Reproducibilidad | 8.4, 11 | Este README; probado desde un clon limpio el 28-nov (modelo de la Release con SHA-256 correcto) |
| Huella computacional | 9.2 | ≈ 12.0 g de CO2 con tiempos reales (`src/huella.py --api-min 5.04`); estimación con el TDP de cada equipo |
| Informe final | 1 a 12 | `docs/informe/` |
| Demostración | 11.3 | En vivo en la exposición (sin video) |

Estado final y checklist de la exposición: `docs/pendientes.md`.
