#!/bin/sh
set -eu
mkdir -p .cache
node fetch.mjs
node specs.mjs
curl -fsSL https://d1.awsstatic.com/training-and-certification/docs-machine-learning-engineer-associate/AWS-Certified-Machine-Learning-Engineer-Associate_Exam-Guide.pdf -o .cache/ml.pdf
python3 -c 'import pypdf;print("\n".join(p.extract_text() for p in pypdf.PdfReader(".cache/ml.pdf").pages))' > .cache/ml.txt
node matrix.mjs
node validate.mjs --links
