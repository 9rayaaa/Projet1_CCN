#!/usr/bin/env bash
set -euo pipefail

if ! command -v pdflatex >/dev/null 2>&1; then
  printf 'Error: pdflatex is required. Install TeX Live or MacTeX.\n' >&2
  exit 1
fi

file=${1:-rapport.tex}
if [[ ! -f $file ]]; then
  printf 'Missing source: %s/%s\n' "$PWD" "$file" >&2
  exit 2
fi

job=${file%.tex}
mkdir -p build
for ext in aux out toc lof lot; do
  : > "build/$job.$ext"
done

for pass in 1 2 3; do
  printf 'Compiling %s (pass %s/3)...\n' "$file" "$pass"
  if ! pdflatex -interaction=nonstopmode -halt-on-error -file-line-error \
    -no-shell-escape -output-directory=build "$file" >build/compile.log 2>&1; then
    tail -n 40 build/compile.log >&2
    printf '\nCompilation failed. Full output: %s/build/compile.log\n' "$PWD" >&2
    exit 1
  fi
done

cp -- "build/$job.pdf" "$job.pdf"
printf 'PDF created: %s/%s.pdf\n' "$PWD" "$job"
