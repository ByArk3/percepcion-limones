# Proyecto limones · Madurez del limón sutil (Grupo 3)

Documento único con toda la información del proyecto: qué es, cómo está construido, qué se midió, dónde está cada
cosa y qué falta. Todas las cifras salen de ejecuciones reales (Colab 16-nov-2026 y PC de Franco 16-nov-2026).
Lo que no se ha medido figura como **PENDIENTE**. Actualizado: 03-dic-2026.

Índice:
1. [Datos generales](#1-datos-generales)
2. [El problema](#2-el-problema)
3. [Lógica acordada del proyecto](#3-lógica-acordada-del-proyecto)
4. [Dataset](#4-dataset)
5. [Preprocesamiento y modelo](#5-preprocesamiento-y-modelo)
6. [Resultados del modelo](#6-resultados-del-modelo-secciones-4-a-6)
7. [Pipeline batch en Spark](#7-pipeline-batch-en-spark-sección-7)
8. [Servicio de inferencia: web + API + base de datos](#8-servicio-de-inferencia-web--api--base-de-datos-sección-81)
9. [MLflow: seguimiento y registro](#9-mlflow-seguimiento-y-registro-secciones-82-y-83)
10. [Reproducibilidad](#10-reproducibilidad-sección-84)
11. [Huella computacional](#11-huella-computacional-sección-92)
12. [Arquitectura completa](#12-arquitectura-completa)
13. [Estructura del repositorio](#13-estructura-del-repositorio)
14. [Cómo correr cada parte](#14-cómo-correr-cada-parte-windows-powershell)
15. [Entornos y versiones](#15-entornos-y-versiones)
16. [Cronología del trabajo](#16-cronología-del-trabajo)
17. [Limitaciones y problemas conocidos](#17-limitaciones-y-problemas-conocidos)
18. [Pendientes](#18-pendientes)
19. [Índice de archivos de evidencia](#19-índice-de-archivos-de-evidencia)

---

## 1. Datos generales

| Campo | Valor |
|---|---|
| Curso | Percepción Computacional (ISIA-111), UPAO, NRC 6013, 2026-II |
| Docente | Ms. Armando Caballero Alvarado |
| Grupo | 3: Franco Márquez (coordina), Joel "Ark", Guinno, Leoncio |
| Repositorio | https://github.com/ByArk3/percepcion-limones |
| Modelo publicado | Release `modelo-v1`: https://github.com/ByArk3/percepcion-limones/releases/tag/modelo-v1 |
| Entregas | Parcial (secciones 1 a 6) entregado, nota 19/20. Final (semana 14): secciones 7 a 12, repositorio y exposición (sin video: el sistema se muestra en vivo en la exposición) |
| Plantilla | `ESTRUCTURA_DEL_PROYECTO_PERCEPCION_COMPUTACIONAL.docx` (pesos: sección 7 = 25 %, sección 8 = 25 %) |

## 2. El problema

Clasificar la madurez del **limón sutil** (*Citrus aurantifolia*) a partir de una foto en tres clases, según el
porcentaje de cáscara amarilla (NTP 011.006 y criterio del equipo):

| Clase | % de superficie amarilla |
|---|---|
| Verde | menos de 10 % |
| Pintón | de 10 a 30 % |
| Maduro | más de 30 % |

Alcance: solo limón sutil; el sistema **no** detecta defectos ni otras especies. Arquitectura elegida: **batch**
(lotes de fotos por recepción o turno), con un servicio web para fotos sueltas o lotes chicos.

## 3. Lógica acordada del proyecto

No se cambia sin acuerdo del equipo (CLAUDE.md, sección 5).

| # | Tema | Decisión |
|---|---|---|
| 1 | Métricas | Exactitud y F1 macro + precisión, recall y F1 por clase; media ± desv. de 3 semillas (42, 7, 123) |
| 2 | Metas | Exactitud ≥ 0.85 · F1 macro ≥ 0.85 · Recall Maduro ≥ 0.90 · Precisión Maduro ≥ 0.90 · FP Maduro ≤ 0.05 · F1 Verde ≥ 0.85 · F1 Pintón ≥ 0.75 |
| 3 | H1 | ResNet18 vs mejor clásico (SVM espectral): F1 macro ≥ 1 − (1 − F1_SVM)/2 y recall Maduro ≥ 0.90 |
| 4 | Umbral de color | H < 27 fijo (OpenCV 0-179) para contar un píxel como amarillo |
| 5 | H2 (Spark) | Eficiencia ≥ 0.8 anulada (hardware limitado). Criterio vigente: variación del tiempo por foto < 15 % de 100 a 1,000 fotos |
| 6 | Prueba | Todas las fotos, partición 70/15/15 estratificada, semilla 42 |
| 7 | Desempeño desagregado | Por celular (A26, RN10, R14P, A56) |
| 8 | Arquitectura | Batch |
| 9 | Operación | API en Docker, latencia mediana < 150 ms por foto (y p95 reportado), en CPU |
| 10 | Informe 7.4 | Quitar la frase "1.96× en otra máquina con 2 núcleos físicos" (sin evidencia) |

## 4. Dataset

- Fotos tomadas por los integrantes con sus celulares. Están en Google Drive, **no** en el repositorio
  (ver `data/README.md`). Copia local en la PC: `D:\Proyectos\percepcion-limones\dataset_limon_sutil\etiquetado_final_agregarfotos`.
- Estructura: `Integrante/clase_integrante/foto.jpg` (por ejemplo `Ark/verde_ark/v_A26_601.jpg`). Solo se usan
  subcarpetas `verde_*`, `pinton_*`, `maduro_*`.
- Nombre de foto: `CLASE_CELULAR_NUMERO.jpg`. Celulares: Guinno `RN10`, Franco `R14P` (hoy todavía `FRANCO`),
  Leoncio `A56`, Ark `A26`.

Composición al 16-nov-2026 (236 fotos):

| Integrante (celular) | Verde | Pintón | Maduro | Total |
|---|---|---|---|---|
| Ark (A26) | 63 | 34 | 51 | 148 |
| Franco (FRANCO) | 23 | 0 | 23 | 46 |
| Guinno (RN10) | 16 | 0 | 10 | 26 |
| Leoncio (LEONCIO) | 2 | 10 | 4 | 16 |
| **Total** | 104 | 44 | 88 | **236** |

- El notebook quita **9 duplicados** (MD5 y dHash) y analiza **227 fotos** (verde 96, pintón 43, maduro 88).
- Antiguas (del parcial) vs nuevas: verde 68/28, pintón 19/24, maduro 10/78.
- Partición 70/15/15: entrenamiento 158 (67/30/61), validación 34 (14/7/13), prueba 35 (15/6/14).
- Calidad de etiquetas: 47 fotos (coincidencia 79.3 %, 180 de 227) no coinciden con el % de amarillo medido con
  H < 27. Casi todos los pintones de Ark tienen menos de 10 % de amarillo. Con las etiquetas de entrenamiento, el
  umbral que más coincidiría sería H < 31 (solo alerta; el umbral sigue fijo en 27).
- Tono mediano por clase (OpenCV): verde 39.4 ± 4.2, pintón 31.6 ± 1.7, maduro 25.2 ± 2.7.

## 5. Preprocesamiento y modelo

**Preprocesamiento** (`modelo/preprocesamiento.py`, exportado por la celda 13.2 del notebook; el mismo archivo lo usan
el entrenamiento, Spark y la API):

1. `cargar`: abre la foto, corrige la orientación EXIF y la reduce a 600 px de lado (LANCZOS).
2. `segmentar`: máscara del limón con Otsu sobre la saturación, mayor componente conexa y relleno de huecos.
3. `corregir`: iluminación (flat-field estimado del fondo) y balance de blancos con el fondo como referencia.
4. `recortar`: recorte cuadrado centrado en el limón, 224 × 224.
5. BGR → RGB, `ToTensor`, `Normalize` con media/desv de ImageNet.

**Modelo**: ResNet18 de torchvision con pesos de ImageNet; se congelan conv1 a layer3 y se entrenan layer4 y una
capa final nueva FC(512 → 3). AdamW (lr 1e-4, weight decay 1e-4) con decaimiento coseno, lote 16, 30 épocas,
pesos por clase [0.79, 1.76, 0.86], aumento de datos (volteos, rotación 180°, brillo ±15 % sin cambiar el tono).
Se guarda la mejor época según F1 macro de validación. 11,178,051 parámetros (8,395,267 entrenables).

**Modelo desplegado** (`modelo/modelo_info.json` + Release `modelo-v1`):

| Campo | Valor |
|---|---|
| Formato | TorchScript (`resnet18_limon.pt`, 44.9 MB, 44,910,442 bytes) |
| Semilla / épocas | 42 / 30 |
| SHA-256 | `8eec3d12ef05ec3286157fe2f8174f82b3b2d4ca237348b3576658e77dbf62ef` |
| Métricas de prueba (solo semilla 42) | exactitud 0.8857, F1 macro 0.8571, recall Maduro 0.9286, precisión Maduro 0.9286, FP Maduro 0.0476 |
| Entrenado | Google Colab, GPU Tesla T4, 16-nov-2026 17:20 |

## 6. Resultados del modelo (secciones 4 a 6)

Corrida final: Colab, GPU Tesla T4, 16-nov-2026
(`notebooks/Grupo3_limones_drive_Colab_ejecutado_16nov.ipynb`).

### 6.1 Comparación de modelos (prueba, 35 fotos)

| Modelo | Exactitud | F1 macro | Recall Maduro | Precisión Maduro | FP Maduro |
|---|---|---|---|---|---|
| HOG + LBP + color + SVM (baseline) | 0.771 | 0.703 | 1.000 | 0.700 | 0.286 |
| Descriptores espectrales y de color + SVM (mejor clásico) | 0.914 | 0.897 | 0.929 | 1.000 | 0.000 |
| **ResNet18** (media ± desv., 3 semillas) | 0.895 ± 0.016 | 0.870 ± 0.023 | 0.976 ± 0.041 | 0.976 ± 0.041 | 0.016 ± 0.027 |

- Baseline: mejores hiperparámetros C = 1, gamma = 0.0001; F1 macro en validación cruzada 0.549; latencia 1.41 ms/muestra.
- ResNet18 por semilla (exactitud / F1 macro / recall Maduro): s42 0.886 / 0.857 / 0.929 (modelo exportado);
  s7 0.886 / 0.857 / 1.000; s123 0.914 / 0.896 / 1.000.
- Latencia en el notebook: 2.8 ms/muestra (GPU).

### 6.2 Por clase (ResNet18, media ± desv.)

| Clase | N prueba | Precisión | Recall | F1 |
|---|---|---|---|---|
| Verde | 15 | 0.974 ± 0.044 | 0.822 ± 0.038 | 0.892 ± 0.036 |
| Pintón | 6 | 0.639 ± 0.024 | 0.889 ± 0.096 | 0.743 ± 0.049 |
| Maduro | 14 | 0.976 ± 0.041 | 0.976 ± 0.041 | 0.976 ± 0.041 |

### 6.3 Metas (sección 3.3): 6 de 7

| Métrica | Meta | Valor | ¿Cumple? |
|---|---|---|---|
| Exactitud | ≥ 0.85 | 0.895 ± 0.016 | Sí |
| F1 macro | ≥ 0.85 | 0.870 ± 0.023 | Sí |
| Recall Maduro | ≥ 0.90 | 0.976 ± 0.041 | Sí |
| Precisión Maduro | ≥ 0.90 | 0.976 ± 0.041 | Sí |
| Falsos positivos de Maduro | ≤ 0.05 | 0.016 ± 0.027 | Sí |
| F1 Verde | ≥ 0.85 | 0.892 ± 0.036 | Sí |
| F1 Pintón | ≥ 0.75 | 0.743 ± 0.049 | **No** |

Con 35 fotos de prueba, 1 foto equivale a 2.9 puntos de exactitud.

### 6.4 Hipótesis H1: no se cumple

Umbral final = 1 − (1 − 0.897)/2 = **0.949**, fijado como `H1_UMBRAL_FINAL` en la celda 2.2 (decisión del 30-nov). ResNet18: F1 macro 0.870, recall Maduro 0.976 → **H1 no se cumple**.
El mejor clásico (SVM espectral, F1 0.897) supera a la ResNet18; con 35 fotos de prueba la diferencia es de 1 o 2 fotos.
Mejora de la ResNet18 sobre el baseline HOG: +16.7 puntos de F1 macro.

### 6.5 Otros resultados

- **Intervalos de Wilson (95 %):** recall Maduro s42 13/14 = 0.929 [0.69, 0.99]; s7 y s123 14/14 = 1.000 [0.78, 1.00].
  Exactitud s42 y s7 31/35 = 0.886 [0.74, 0.95]; s123 32/35 = 0.914 [0.78, 0.97].
- **Por celular (prueba):** A26 21 fotos (exactitud 0.841 ± 0.027, F1 0.832 ± 0.028); FRANCO 8; LEONCIO 2; RN10 4.
  Con menos de 10 fotos por celular el resultado no es confiable (limitación, sección 9.2).
- **Comparación de entradas (semilla 42):** sin corrección F1 0.828; con corrección 0.857; corrección + CLAHE 0.857;
  descriptores espectrales + SVM 0.897.
- **Energía espectral:** la FFT baja concentra 98.6 % (verde), 99.2 % (pintón) y 99.4 % (maduro) de la energía;
  el verde tiene más energía en frecuencias medias y altas.
- **Errores de la ResNet18 (semilla 42):** `p_A26_644` (0.2 % de amarillo) → maduro; `v_A26_661` y `v_A26_659` → pintón;
  `m_FRANCO_222` (25.9 % de amarillo, que por la regla sería pintón) → pintón.

## 7. Pipeline batch en Spark (sección 7)

Corre en Docker porque Spark 4.0 necesita Java 17 o 21 y la PC tiene Java 23. Ejecutado en la PC de Franco el
16-nov-2026 (lote `2026-11-16`, 236 fotos). Código en `pipeline/`; resultados en `resultados_spark/`.

### 7.1 Diagrama (cada caja existe en el código)

```mermaid
flowchart LR
    A["Fotos de los celulares<br/>(verde_*, pinton_*, maduro_*)"]
    B["Data lake<br/>datos/lago/lote=AAAA-MM-DD/celular=XXX/clase=YYY/<br/>(preparar_lago.armar_lago)"]
    C["Spark binaryFile<br/>path, content, lote, celular, clase<br/>(inferencia.leer_lago)"]
    D["coalesce(núcleos)<br/>(job_batch.py)"]
    E["mapInPandas: ResNet18 TorchScript<br/>cargada UNA vez por partición<br/>(inferencia.funcion_particion)"]
    F["Parquet particionado por predicción<br/>(job_batch.py)"]
    G["Consumidor: consulta con PartitionFilters<br/>y pestaña Lotes de Spark de la web"]
    A --> B --> C --> D --> E --> F --> G
```

### 7.2 Implementación (7.3)

- **Lectura:** `binaryFile` con `pathGlobFilter *.jpg`; `lote`, `celular` y `clase` salen de las carpetas `clave=valor`.
  236 fotos copiadas al lago (501.7 MB); 9 archivos ignorados (`registro_*.csv` del etiquetado, ninguna foto).
- **Modelo una vez por partición:** `mapInPandas` carga el TorchScript al inicio de cada partición y procesa lotes de 16.
- **Coherencia:** diferencia máxima Spark vs bucle secuencial de Python = **1.19e-07** (tolerancia 1e-5), misma
  predicción en 236/236 fotos, MD5 iguales.
- **Escritura:** Parquet con `partitionBy("prediccion")` en 5.33 s. El plan de `prediccion = 'maduro'` muestra
  `PartitionFilters: [..., (lote = 2026-11-16), (prediccion = maduro)]`.

Particiones (cada configuración medida 2 veces, alternadas; se toma la menor):

| Configuración | Particiones | Cargas del modelo | Tiempo (s) | ms/foto |
|---|---|---|---|---|
| Sin ajustar (binaryFile) | 12 | 12 | 32.406 | 137.3 |
| `coalesce(8)` | 8 | 8 | 32.278 | 136.8 |

`coalesce` reduce las cargas del modelo de 12 a 8, pero con 236 fotos el tiempo no cambia de forma apreciable
(cada carga tarda ~2 s y se hacen en paralelo). La variación entre repeticiones fue de ~6 %.

### 7.3 Speedup (7.4) · 1,000 fotos, Spark `local[8]`, 1 hilo de PyTorch por tarea

| Configuración | k | Tiempo (s) | Speedup vs secuencial | Ideal | Eficiencia | Speedup vs Spark k=1 |
|---|---|---|---|---|---|---|
| Secuencial (Python puro) | 1 | 362.991 | 1.000 | 1 | 1.000 | — |
| Spark `repartition(1)` | 1 | 321.394 | 1.129 | 1 | 1.129 | 1.00 |
| Spark `repartition(2)` | 2 | 188.444 | 1.926 | 2 | 0.963 | 1.71 |
| Spark `repartition(4)` | 4 | 125.927 | 2.883 | 4 | 0.721 | 2.55 |
| Spark `repartition(8)` | 8 | 112.586 | 3.224 | 8 | 0.403 | 2.85 |

- El bucle secuencial clasifica de a 1 foto y Spark en lotes de 16: parte del 1.13× con k = 1 viene de eso. La
  columna "vs Spark k=1" aísla el paralelismo. Opción para repetir la medición en igualdad: `--secuencial-por-lotes`.
- De 4 a 8 particiones casi no mejora: el i7-4770 tiene 4 núcleos físicos (8 lógicos con hyperthreading).
  3.224 / 4 = 0.81 respecto de los núcleos físicos. Lo no paralelizable (lectura, carga del modelo, planificación)
  explica el resto (ley de Amdahl). La eficiencia es solo un dato (criterio anulado).

### 7.4 Volumen y H2

| Fotos | Tiempo (s) | ms/foto | Variación vs 100 |
|---|---|---|---|
| 100 | 15.708 | 157.1 | 0.0 % |
| 500 | 53.310 | 106.6 | −32.1 % |
| 1000 | 112.586 | 112.6 | −28.3 % |

**H2: −28.3 % → no cumple** con |variación| < 15 % (valor absoluto, decisión del 30-nov: el criterio se mantiene como
estaba definido antes de medir). La variación es negativa: con 100 fotos pesa el costo fijo (8 cargas del modelo,
arranque de tareas). De 500 a 1,000 la variación es +5.6 %: desde 500 fotos el tiempo por foto es estable.

### 7.5 Punto de cruce

| Fotos | Secuencial (s) | Spark k=8 (s) | Gana |
|---|---|---|---|
| 100 | 37.268 | 15.708 | Spark |
| 500 | 162.896 | 53.310 | Spark |
| 1000 | 362.991 | 112.586 | Spark |

Spark gana en todo el rango medido. Ajuste lineal: secuencial −6.14 s + 363.5 ms/foto; Spark 2.89 s + 108.1 ms/foto.
El "cruce en ~35 fotos" es una extrapolación por debajo de lo medido (el costo fijo negativo del secuencial es ruido).

### 7.6 Parquet vs CSV (236 filas)

| Formato | Bytes | Leer 1 columna (s, mediana de 5) |
|---|---|---|
| Parquet | 62,752 | 0.2980 |
| CSV | 38,937 | 0.2353 |

Con tan pocas filas, Parquet salió más grande y más lento (sus metadatos pesan más que los datos y está repartido en
3 carpetas). Sus ventajas aparecen con volúmenes grandes.

### 7.7 Consulta del consumidor (no es evaluación: el lote incluye fotos de entrenamiento)

| Celular | Maduro | Pintón | Verde |
|---|---|---|---|
| A26 | 46 | 41 | 61 |
| FRANCO | 22 | 1 | 23 |
| LEONCIO | 2 | 12 | 2 |
| RN10 | 10 | 2 | 14 |

### 7.8 Datos de la ejecución

- Imagen `limon-spark:1.0`: 1.12 GB comprimida, 3.97 GB en disco; construcción 694 s.
- Tiempos: job 5.8 min, mediciones 25.0 min, total 30.8 min.
- Spark en Colab (sección 14 del notebook, solo referencia): 2 núcleos, speedup máximo 1.25 con 500 fotos,
  variación 100 → 1,000 de −9.2 % (pipeline viejo de descriptores con RDD y `count()`; no comparable).

## 8. Servicio de inferencia: web + API + base de datos (sección 8.1)

Tres contenedores con `docker-compose.yml`. Funciona en la PC de Franco.

| Contenedor | Imagen | Lenguaje | Qué hace | Puerto |
|---|---|---|---|---|
| frontend | `nginx:1.28.0-alpine` | HTML, CSS, JavaScript (sin frameworks) | Página web; manda `/api/...` al backend | 8080 |
| backend | `python:3.11.18-slim-bookworm` | Python (FastAPI 0.163.1, PyTorch 2.15.0+cpu) | Carga el modelo una vez, clasifica, guarda | 8000 |
| db | `postgres:17.6-alpine` | SQL | Historial de predicciones y lotes de Spark | interno |

**Endpoints:**

| Método y ruta | Qué hace |
|---|---|
| `GET /health` | `{"estado": "ok", "version_modelo", "sha256", ...}` |
| `GET /modelo` | Datos de `modelo_info.json` (la web los muestra; no hay cifras escritas a mano) |
| `POST /predict` | Una foto → `{"clase", "probabilidades", "version_modelo", "sha256", "latencia_ms"}` |
| `POST /predict_lote` | Un `.zip` (máximo 300 fotos o 200 MB) → conteo por clase y una fila por foto |
| `GET /historial` | Últimas predicciones guardadas |
| `POST /lotes/sincronizar` | Copia a PostgreSQL el Parquet de Spark (volumen `limon-datos`) |
| `GET /lotes` | Fotos por lote, celular y predicción |

**Página web** (http://localhost:8080): tema oscuro, cabecera verde a amarillo, 4 tarjetas con métricas del modelo
desplegado leídas de `modelo_info.json` (exactitud 88.6 %, F1 0.857, recall Maduro 0.929, 158 fotos de entrenamiento)
y 4 pestañas: Analizar (foto o zip, con descarga CSV), Historial, Lotes de Spark y Sobre el modelo.

**Base de datos:** tabla `predicciones` (fecha, origen, archivo, MD5, clase, 3 probabilidades, latencia, versión y
SHA-256 del modelo; la foto no se guarda) y tabla `predicciones_spark`.

**Medido en la PC (30-nov-2026):**

| Imagen | Comprimida (CONTENT SIZE) | En disco (DISK USAGE) |
|---|---|---|
| `limon-backend:1.0` | 479 MB | 2.14 GB |
| `limon-frontend:1.0` | 21 MB | 73.7 MB |
| `postgres:17.6-alpine` | 111 MB | 398 MB |

`curl` (en `resultados_servicio/evidencias_8_1.txt`):
- `GET /health` → `{"estado":"ok","version_modelo":"modelo-v1","sha256":"8eec3d12...","sha256_coincide_con_info":true,...}`
- `POST /predict` con `m_A26_601.jpg` → `maduro`, probabilidades verde 0.003633, pintón 0.031521, maduro 0.964845.
  **Iguales a las de Spark** para la misma foto (`spark_predicciones.csv`: 0.0036334, 0.0315214, 0.9648453).

| Medición (200 llamadas + 5 de calentamiento, fotos reales del dataset) | Ida y vuelta mediana | p95 | Backend mediana | Decodificar | Preprocesar | Modelo | Guardar en BD | Red + multipart |
|---|---|---|---|---|---|---|---|---|
| 1. Oficial inicial (`resultados_servicio/latencia_resumen.txt`) | 457.6 ms | 542.9 | 290.5 | — | — | — | — | — |
| 2. Con desglose (`desglose/`) | 433.6 ms | 501.2 | 280.6 | 144.7 | 95.9 | 35.6 | 140.2 | 8.6 |
| 3. Conexión a la BD reutilizada (`optimizado/`) | 414.5 ms | 459.9 | 266.6 | 139.9 | 93.1 | 33.6 | 129.4 | 8.9 |
| 4. **Final: sin esperar al disco** (`sin_fsync/`) | **272.1 ms** | **315.2** | 259.5 | 135.9 | 93.2 | 31.9 | 3.0 | 6.5 |

- **Meta (lógica 9, mediana < 150 ms): NO CUMPLE** (272.1 ms). **Criterio de promoción (p95 < 150 ms): NO CUMPLE** (315.2 ms).
- **Dónde se va el tiempo (medición final):** decodificar la foto original del celular (JPEG completo + EXIF + reducir a
  600 px) 135.9 ms y preprocesar (segmentar + corregir iluminación + recortar) 93.2 ms: **~229 ms, el 86 %** del tiempo
  del servidor. **El modelo ResNet18 en CPU solo tarda 31.9 ms** (cumpliría la meta por sí solo).
- **Optimizaciones medidas (no cambian ninguna predicción):**
  1. Reutilizar una sola conexión a PostgreSQL: guardar bajó de 140.2 a 129.4 ms (poco: no era la causa principal).
  2. No esperar a que cada guardado quede escrito en disco (`synchronous_commit off`): guardar bajó de 129.4 a 3.0 ms.
     Prueba directa en PostgreSQL: INSERT 42.4 ms con espera y 0.4 ms sin ella (disco virtual de Docker Desktop).
     Costo: ante un apagón se perderían las predicciones del último instante (menos de 1 s); la base no se corrompe.
  Resultado: mediana de 457.6 a **272.1 ms (−40.5 %)**, p95 de 542.9 a 315.2 ms.
- **Por qué no se puede bajar más sin cambiar el sistema:** el preprocesamiento es el acordado y el mismo del
  entrenamiento; cambiarlo (por ejemplo, decodificar la foto a menor resolución) haría que las predicciones de la API
  dejen de coincidir con las del modelo entrenado. Opciones para el futuro (no hechas): que el celular envíe la foto ya
  reducida, o reentrenar con un preprocesamiento más liviano.
- Los 2.8 ms del notebook no se comparan: GPU, por lotes y con las fotos ya preprocesadas.

## 9. MLflow: seguimiento y registro (secciones 8.2 y 8.3)

`mlflow.db` de la corrida del 16-nov (experimento `limon_madurez`):

| Corrida | Variante | test F1 macro | test recall Maduro | Duración |
|---|---|---|---|---|
| `resnet18_corregida_s42` | corregida, seed 42 | 0.8571 | 0.9286 | 35.6 s |
| `resnet18_corregida_s7` | corregida, seed 7 | 0.8571 | 1.0000 | 32.3 s |
| `resnet18_corregida_s123` | corregida, seed 123 | 0.8963 | 1.0000 | 32.3 s |
| `resnet18_cruda_s42` | sin corrección | 0.8280 | 0.9286 | 32.7 s |
| `resnet18_clahe_s42` | corregida + CLAHE | 0.8571 | 1.0000 | 32.0 s |

Cada corrida guarda por época `perdida_train`, `perdida_val`, `f1_train`, `f1_val` y al final las métricas `test_*`.

`src/registrar_modelo.py` (probado con este `mlflow.db` real):

- Agrega tags (integrante, commit del notebook `44b7ddf`, entorno) a las 5 corridas.
- Crea una corrida `registro_modelo_*` con el `.pt`, `modelo_info.json`, `preprocesamiento.py`, la tabla de metas,
  la latencia y las figuras como artefactos.
- Registra **`limon-madurez` versión 1** con tag `sha256 = 8eec3d12...`.
- **Criterio de promoción:** 7 metas y latencia p95 < 150 ms en el contenedor → alias `produccion`; si no, `candidato`.
  Hoy: **candidato** (F1 Pintón 0.743 < 0.75 y latencia p95 315.2 ms > 150 ms).
- **Cómo sabe el servicio qué versión usa:** el backend devuelve el `sha256` en `/health` y en cada `/predict`; cada
  fila de PostgreSQL lo guarda; el mismo valor es el tag de la versión 1 en el registro.

**Hecho en la PC (30-nov):** `limon-madurez` versión 1 con alias **`candidato`** y tags `sha256`, `metas_cumplidas = 6/7`,
`latencia_p95_ms = 315.2`, `criterio` y `motivo`. Mejor F1 de validación por corrida (época): s42 1.000 (6), s7 0.921 (5),
s123 1.000 (5), cruda 1.000 (6), CLAHE 0.964 (6). Detalle en `resultados_mlflow/` y en el README.

## 10. Reproducibilidad (sección 8.4)

- **Semillas:** partición `random_state=42`; entrenamiento con 42, 7 y 123 (`random`, NumPy, PyTorch y CUDA).
- **Versiones exactas:** `requirements.txt` (entrenamiento), `pipeline/requirements.txt` (Spark),
  `servicio/backend/requirements.txt` (API). Imágenes base con versión fija.
- **Scripts:** `src/entrenar.py` y `src/evaluar.py` repiten el proceso del notebook (misma lógica). Las cifras del
  informe salen del notebook del 16-nov; los scripts sirven para que un tercero lo repita.
- **Fuentes de no determinismo medidas:**
  - Mismo código y GPU (13-nov vs 16-nov): recall Maduro de la semilla 42 pasó de 14/14 a 13/14 y el baseline de
    F1 0.680 a 0.703. Solo cambió el nombre de las fotos de Franco (operaciones no deterministas en GPU y orden de lectura).
  - CPU vs GPU: 04-nov en la PC (CPU, 204 fotos) F1 0.909 ± 0.025 vs Colab 21-oct (GPU) 0.879 ± 0.058.
  - Pocas fotos de prueba (35): diferencias menores a ~3 puntos no son concluyentes.
- **Spark y API son deterministas:** misma foto → mismas probabilidades (diferencias menores a 1e-6).
- Prueba desde un clon limpio en la nube: descarga el modelo de la Release (SHA-256 correcto), evalúa y el
  `docker-compose` es válido.

## 11. Huella computacional (sección 9.2)

`python src/huella.py` · energía = potencia (TDP) × tiempo; CO2 = energía × factor de la red.

| Etapa | Tiempo real | Potencia | Energía | CO2 |
|---|---|---|---|---|
| Entrenamiento ResNet18, 5 corridas (Colab, GPU T4) | 164.9 s | 70 W | 0.00321 kWh | 0.72 g (referencia) |
| Spark: job + mediciones (PC, i7-4770) | 30.8 min | 84 W | 0.04312 kWh | 9.68 g |
| API: 4 mediciones de latencia (PC) | 5.04 min (800 llamadas) | 84 W | 0.00706 kWh | 1.58 g |
| **Total** | | | **0.05338 kWh** | **≈ 12.0 g** |

- Factor de la red del Perú: **224.48 g CO2/kWh (2024)**, Our World in Data con datos de Ember
  (https://ourworldindata.org/co2/country/peru). Rango de otras fuentes: 197 g/kWh (LowCarbonPower) a 238 g/kWh
  (Inzonex). No se encontró un factor oficial de MINEM/COES.
- Supuestos: TDP como tope; no incluye el resto de la PC; el servidor de Colab no está en el Perú.
  **Verificar** 84 W del i7-4770 en Intel ARK y 70 W de la T4 en la hoja de NVIDIA.

## 12. Arquitectura completa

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
    NB["Notebook en Colab<br/>(entrenamiento)"] --> M
    NB --> MF
```

Dos caminos con el mismo modelo y el mismo preprocesamiento: **Spark** para lotes grandes por turno (sección 7) y la
**API web** para fotos sueltas o zips chicos (sección 8). Todo en contenedores Docker.

## 13. Estructura del repositorio

```
percepcion-limones/
├── README.md                       instalación, ejecución y reproducibilidad
├── requirements.txt                versiones exactas de la corrida final (Colab, 16-nov)
├── requirements_local.txt          librerías del notebook local (sin versiones; histórico)
├── docker-compose.yml              frontend + backend + PostgreSQL
├── .env.ejemplo                    clave local de PostgreSQL (copiar a .env)
├── .gitignore, .dockerignore
├── CLAUDE.md                       guía de trabajo del equipo
├── data/README.md                  cómo obtener las fotos
├── docs/
│   ├── informe/                    informe final (Word y PDF)
│   ├── PROYECTO_LIMONES.md         este documento
│   ├── GUIA_MODELO_COLAB_A_PC.md   guía paso a paso usada en la PC
│   ├── resultados_para_informe.md  cifras reales e interpretación, sección por sección
│   └── pendientes.md               estado final y checklist de la exposición
├── notebooks/
│   ├── Grupo3_limones_drive_Colab.ipynb              notebook de Colab (sin salidas)
│   ├── Grupo3_limones_drive_Colab_ejecutado_16nov.ipynb  corrida final con salidas
│   ├── Grupo3_limones_local.ipynb                    versión para la PC
│   └── Ordenar_fotos_Drive_Grupo3.ipynb              renombrar fotos en Drive
├── modelo/                         modelo_info.json, preprocesamiento.py, README (el .pt en la Release)
├── src/
│   ├── comun.py, metricas.py       parámetros acordados y métricas
│   ├── datos/                      inventario.py, limpieza.py, particion.py
│   ├── modelos/resnet.py           ResNet18, Dataset, predicción
│   ├── entrenar.py, evaluar.py     entrenamiento y evaluación
│   ├── perfilar_entrenamiento.py   sección 5.5
│   ├── registrar_modelo.py         secciones 8.2 y 8.3
│   └── huella.py                   sección 9.2
├── pipeline/                       Spark: Dockerfile, requirements, preparar_lago, inferencia, job_batch,
│                                   medir_escalabilidad, correr_todo.ps1, README
├── servicio/
│   ├── backend/                    Dockerfile, requirements, app/main.py, app/modelo.py, app/base_datos.py
│   ├── frontend/                   Dockerfile, nginx.conf, web/index.html, app.js, estilos.css
│   ├── db/init.sql
│   └── README.md
├── pruebas/                        cliente.py, medir_latencia.py, prueba_fotos_nuevas.py, capturas/
├── resultados_spark/               logs, tablas, figuras, plan y consola reales (PC, 16-nov)
└── resultados_servicio/            tamaños, curl y 4 mediciones de latencia (PC, 30-nov)
```

No se suben: fotos, `*.pt`, `mlflow.db`, `datos/` (lago y Parquet), `.env`, `*.docx`, `*.zip`.

## 14. Cómo correr cada parte (Windows, PowerShell)

Desde `D:\Proyectos\percepcion-limones\repo`, después de `git pull`.

**Modelo (una vez):**
```powershell
Invoke-WebRequest -Uri https://github.com/ByArk3/percepcion-limones/releases/download/modelo-v1/resnet18_limon.pt -OutFile modelo\resnet18_limon.pt
Get-FileHash modelo\resnet18_limon.pt -Algorithm SHA256
```

**Spark (sección 7), un solo comando:**
```powershell
powershell -ExecutionPolicy Bypass -File .\pipeline\correr_todo.ps1
```
Opciones: `-SoloMediciones`, `-Con5000`, `-SecuencialPorLotes`, `-Lote AAAA-MM-DD`.

**Servicio (sección 8.1):**
```powershell
copy .env.ejemplo .env
docker compose up -d --build
docker compose ps
```
Abrir http://localhost:8080 (web) y http://localhost:8000/docs (API). Apagar con `docker compose down`.

**Entrenamiento:** notebook `notebooks/Grupo3_limones_drive_Colab.ipynb` en Colab con GPU T4 ("Ejecutar todas"),
o `python -m src.entrenar --fotos <carpeta>` (ver README).

Comandos de evidencias, MLflow, perfil y huella: `docs/pendientes.md`.

## 15. Entornos y versiones

| Etapa | Dónde | Hardware | Software |
|---|---|---|---|
| Entrenamiento | Google Colab | GPU Tesla T4 | Python 3.13.16, PyTorch 2.14.1+cu130, torchvision 0.29.1, NumPy 2.4.6, pandas 2.2.3, OpenCV 4.14.0, scikit-learn 1.6.1, scikit-image 0.25.2, PyWavelets 1.8.0, Pillow 11.3.0, matplotlib 3.10.0, MLflow 3.18.0, PySpark 4.0.5, torchinfo 1.8.0 |
| Spark | PC, Docker Desktop (WSL2) | Intel Core i7-4770 @ 3.40 GHz, 4 núcleos físicos / 8 lógicos; Docker: 8 CPUs, 14.3 GB | Python 3.11.18, OpenJDK 17.0.21, PySpark 4.0.1, PyTorch 2.15.0+cpu, torchvision 0.29.2+cpu, NumPy 2.3.5, pandas 2.3.3, OpenCV 5.0.0, Pillow 12.0.0, PyArrow 20.0.0, MLflow 3.18.0 |
| Servicio | PC, Docker Desktop | igual que Spark | FastAPI 0.163.1, uvicorn 0.54.0, psycopg 3.3.9, PyTorch 2.15.0+cpu, PostgreSQL 17.6, nginx 1.28.0 |

La PC no tiene GPU NVIDIA: el entrenamiento se hizo en Colab y la inferencia (Spark y API) en la PC con CPU.

## 16. Cronología del trabajo

| Fecha | Qué se hizo |
|---|---|
| 19-oct / 21-oct | Corridas del parcial; Colab con GPU dio F1 0.879 ± 0.058 |
| 04-nov | Corrida exploratoria en la PC (CPU, 204 fotos): F1 0.909 ± 0.025. Spark no arrancó en Windows (Java 23) → decisión: Spark en Docker |
| 13-nov | Se crea el repositorio en GitHub; se escribe y prueba en la nube el pipeline de Spark (Tarea A). Corrida en Colab del 13-nov |
| 16-nov | Corrida final de entrenamiento en Colab (GPU T4). Se suben `modelo_info.json`, `preprocesamiento.py` y el notebook con salidas; Release `modelo-v1` con el `.pt`. Se descarga el dataset del Drive a la PC (236 fotos). Imagen `limon-spark:1.0` construida y `correr_todo.ps1` ejecutado en la PC: resultados de Spark subidos. Se crea el servicio (frontend + backend + PostgreSQL) y se levanta en la PC |
| 18-nov | `src/` completo (entrenar, evaluar, perfil, registro MLflow, huella), `requirements.txt` exacto, `data/README.md`, README de reproducibilidad, `docs/pendientes.md` |
| 28-nov | Este documento |
| 30-nov | MLflow: tags en las 5 corridas, `limon-madurez` v1 registrado como `candidato`, resumen de corridas |
| 30-nov | Decisiones: corrida final = 16-nov, `H1_UMBRAL_FINAL = 0.949` en los notebooks, H2 con valor absoluto. Evidencias 8.1 en la PC: tamaños, `curl` y latencia; desglose por etapa y 2 optimizaciones del guardado (457.6 → 272.1 ms) |

## 17. Limitaciones y problemas conocidos

- **Datos sin limpiar del todo:** las 16 fotos de Leoncio son de iPhone (no de su A56); `p_LEONCIO_403` y
  `m_LEONCIO_403` son casi la misma foto con clases distintas; las fotos de Franco siguen con código `FRANCO`;
  `p_A26_640` y `m_A26_636` por revisar.
- **Etiquetas de pintón dudosas:** muchos pintones tienen menos de 10 % de amarillo; esto explica en parte por qué
  falla F1 Pintón.
- **Pocas fotos de prueba (35)** y un celular dominante (A26, 21 de 35): los resultados por celular no son concluyentes.
- **Spark procesa los 9 duplicados** que el notebook quita (es un lote de inferencia, no una evaluación).
- **Comparación secuencial vs Spark** con distinto tamaño de lote (1 vs 16); explicado arriba y con opción para repetirla.
- **Huella:** estimación de orden de magnitud (TDP como tope, sin el resto de la PC; región de Colab desconocida).
- **El clásico supera a la ResNet18** en F1 macro (0.897 vs 0.870): H1 no se cumple.
- **Latencia de la API:** mediana 272.1 ms (meta < 150 ms, no cumple). El modelo tarda 31.9 ms; el 86 % del tiempo es
  decodificar y preprocesar fotos de celular a resolución completa (preprocesamiento acordado, no se cambia).
- **H2 no se cumple** (−28.3 % de 100 a 1,000 fotos, por el costo fijo con lotes chicos).
- **Dataset sin la limpieza final:** se decidió no reentrenar; la corrida del 16-nov es la final.

## 18. Pendientes

Solo lo que pide la plantilla. Comandos en `docs/pendientes.md`.

| Qué | Sección | Dónde |
|---|---|---|
| Perfil del entrenamiento (`src/perfilar_entrenamiento.py`) | 5.5 | Colab |
| Redactar el informe (secciones 1 a 12) | todas | Equipo |
| Fragmentos de código con explicación (job del pipeline, API y Dockerfile) | 11.2 | Equipo |
| Video demo: se reemplaza por la demostración en vivo en la exposición (indicarlo en el informe) | 11.3 | Equipo |
| Bitácora y declaración de uso de IA | 11.4 | Equipo |
| Referencias APA 7 (mínimo 8, al menos 3 arbitradas u oficiales, incluir el dataset) | 12 | Equipo |

## 19. Índice de archivos de evidencia

| Evidencia | Archivo | Sección |
|---|---|---|
| Notebook de la corrida final con salidas | `notebooks/Grupo3_limones_drive_Colab_ejecutado_16nov.ipynb` | 4 a 6 |
| Modelo desplegado | `modelo/modelo_info.json` + Release `modelo-v1` | 5.4 / 8 |
| Esquema de binaryFile y conteo por celular | `resultados_spark/log_job_batch.txt`, `tablas/spark_conteo_celular_clase.csv` | 7.3 |
| Sin ajustar vs `coalesce` | `resultados_spark/tablas/spark_particiones.csv` | 7.3 |
| Coherencia Spark vs secuencial | `resultados_spark/tablas/spark_coherencia.csv` | 7.3 |
| Plan con `PartitionFilters` | `resultados_spark/plan_partition_filters.txt` | 7.3 |
| Parquet vs CSV | `resultados_spark/tablas/parquet_vs_csv.csv` | 7.3 |
| Speedup | `resultados_spark/tablas/spark_speedup.csv`, `figuras/spark_speedup.png` | 7.4 |
| Volumen y H2 | `resultados_spark/tablas/spark_volumen.csv`, `figuras/spark_volumen.png` | 7.4 |
| Punto de cruce | `resultados_spark/tablas/spark_cruce.csv`, `figuras/spark_cruce.png` | 7.4 |
| Salida de consola completa | `resultados_spark/consola_correr_todo_2026-11-16.txt` | 7 |
| Diagrama | `pipeline/README.md`, `README.md`, este documento | 7.2 |
| Servicio: tamaños y `curl` | `resultados_servicio/evidencias_8_1.txt` | 8.1 |
| Latencia (4 mediciones) | `resultados_servicio/latencia_resumen.txt`, `desglose/`, `optimizado/`, `sin_fsync/` | 8.1 |
| MLflow: registro y comparación de corridas | `resultados_mlflow/registro_modelo.txt`, `resultados_mlflow/resumen_mlflow.md` | 8.2 / 8.3 |
| Capturas de MLflow (comparación y modelo registrado) | `pruebas/capturas/mlflow_*.png` | 8.2 / 8.3 |
| Perfil del entrenamiento | `resultados_perfil/` (28-nov, CPU, 28 fotos reales) | 5.5 |
| Huella | `src/huella.py`, `docs/resultados_para_informe.md` | 9.2 |
| Cifras e interpretación | `docs/resultados_para_informe.md` | todas |
