"""Run npm run build first. Packages only the protected Worker, never public assets."""
from pathlib import Path
import tarfile
root=Path(__file__).resolve().parent.parent
archive=root.parent/'vuon-toan-activities.tar.gz'
with tarfile.open(archive,'w:gz') as tar:
    tar.add(root/'build/.openai',arcname='.openai')
    tar.add(root/'build/server',arcname='dist/server')
    tar.add(root/'drizzle',arcname='drizzle')
print(archive)
