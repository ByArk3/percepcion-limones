# Perfil del entrenamiento (sección 5.5)

Salida de `src/perfilar_entrenamiento.py` (5 épocas, `num_workers` 0 y 2), ejecutado el 28-nov-2026.

- Equipo: servidor en la nube, Intel Xeon 2.30 GHz, 2 núcleos, 7.8 GB de RAM, **CPU** (sin GPU).
- PyTorch 2.14.1 (la misma versión de la corrida final del 16-nov).
- Fotos: muestra de 28 fotos reales del dataset (12 verdes, 8 pintonas, 8 maduras; celulares A26, FRANCO y LEONCIO),
  de las que 19 quedan en entrenamiento.
- Resultado: la carga de lotes es ~5 % del tiempo de cada época (4.7 % con 0 workers, 5.6 % con 2) → el
  entrenamiento está **limitado por cómputo**, no por la lectura de datos.

Si se corre `notebooks/Perfil_entrenamiento_Colab.ipynb` en Colab con GPU T4 y todas las fotos, sus resultados
pueden reemplazar o complementar estos.
