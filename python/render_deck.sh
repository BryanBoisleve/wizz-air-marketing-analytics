#!/bin/zsh
# Renders a PPTX to PNG images using PowerPoint (PDF export) and Ghostscript.
# Usage: python/render_deck.sh deck.pptx outdir [dpi]
# Result: outdir/deck.pdf and outdir/slide-01.png, slide-02.png, ...
set -e
SRC="$1"; OUT="$2"; DPI="${3:-70}"
CONT="$HOME/Library/Containers/com.microsoft.Powerpoint/Data/Documents"
mkdir -p "$OUT" "$CONT"
cp "$SRC" "$CONT/render_in.pptx"
rm -f "$CONT/render_in.pdf"
SCRIPT="$(mktemp -t render_export).scpt"
cat > "$SCRIPT" <<'EOF'
set base to POSIX path of (path to home folder) & "Library/Containers/com.microsoft.Powerpoint/Data/Documents/"
set src to (POSIX file (base & "render_in.pptx")) as text
set dst to (POSIX file (base & "render_in.pdf")) as text
tell application "Microsoft PowerPoint"
  open src
  delay 6
  save active presentation in dst as save as PDF
  close active presentation saving no
end tell
EOF
osascript "$SCRIPT" >/dev/null
for i in 1 2 3 4 5 6 7 8 9 10; do [ -s "$CONT/render_in.pdf" ] && break; sleep 2; done
cp "$CONT/render_in.pdf" "$OUT/deck.pdf"
find "$OUT" -name 'slide-*.png' -delete
/opt/homebrew/bin/gs -q -dNOPAUSE -dBATCH -sDEVICE=png16m -r"$DPI" -sOutputFile="$OUT/slide-%02d.png" "$OUT/deck.pdf"
ls "$OUT" | grep -c '^slide-' | xargs echo "slides rendered:"
