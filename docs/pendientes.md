# Pendientes · Grupo 3 (actualizado 30-nov-2026)

Solo lo que pide la plantilla oficial (`ESTRUCTURA_DEL_PROYECTO_PERCEPCION_COMPUTACIONAL.docx`).
Comandos en PowerShell desde `D:\Proyectos\percepcion-limones\repo`, después de `git pull`.

Ya está hecho: secciones 4 a 6 (corrida final del 16-nov), 7 (Spark en la PC), 8.1 (servicio, `curl`, latencia y
tamaños de imágenes), 8.4 y 11.1 (README, `requirements.txt`, `data/README.md`, `src/`) y la huella de 9.2.
Decisiones del equipo: ver `CLAUDE.md` (corrida final 16-nov, `H1_UMBRAL_FINAL = 0.949`, H2 con valor absoluto,
demostración en vivo en vez de video).

### 1. MLflow (secciones 8.2 y 8.3): HECHO el 30-nov

Registro, comparación de corridas y capturas en `resultados_mlflow/` y `pruebas/capturas/`.

### 2. Escalamiento del entrenamiento (sección 5.5, opción 2 de la plantilla) · Colab

En una celda nueva al final del notebook ya ejecutado (las fotos quedan en `/content/dataset`):

```python
!git clone https://github.com/ByArk3/percepcion-limones.git /content/repo
%cd /content/repo
!python -m src.perfilar_entrenamiento --fotos /content/dataset --salida /content/resultados_perfil --epocas 3
```

Descargar `/content/resultados_perfil/perfil_entrenamiento.txt` y `.csv`, guardarlos en `resultados_perfil/` del
repositorio y subirlos. (También se puede correr en la PC con CPU; declarar dónde se corrió.)

### 3. Informe final (equipo)

| Sección de la plantilla | Qué falta |
|---|---|
| 1 a 12 | Redactar el informe. Cifras e interpretación: `PROYECTO_LIMONES.md` y `docs/resultados_para_informe.md` |
| 11.2 | Incluir, con explicación, fragmentos de: el job del pipeline (`pipeline/job_batch.py`), el servicio de API (`servicio/backend/app/main.py`) y el Dockerfile (`servicio/backend/Dockerfile`) |
| 11.3 Video demo | La plantilla lo pide; el equipo decidió mostrar el sistema en vivo en la exposición. Indicarlo así en esta sección |
| 11.4 | Bitácora cronológica de problemas y cómo se resolvieron, y la declaración obligatoria de uso de IA (tabla: herramienta, uso, secciones) |
| 12 | Referencias en APA 7: mínimo 8, al menos 3 papers arbitrados o documentación oficial, e incluir el dataset como referencia citable |
