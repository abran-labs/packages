#!/usr/bin/env bash
# Exercise the standalone command the same way a site runs it.
set -euo pipefail
tool=$(realpath "$(dirname "$0")/media.blood")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
blood new "$tmp/demo" --name demo >/dev/null
cd "$tmp/demo"

media() { blood run "$tool" -- "$@"; }
refused() {
  if media "$@" >"$tmp/log" 2>&1; then
    echo "Unexpected success: media $*" >&2
    exit 1
  fi
}

magick -size 80x60 gradient:red-blue -bordercolor none -border 8 "$tmp/first picture.png"
magick -size 96x96 gradient:black-white "$tmp/second.png"
media team/first "$tmp/first picture.png" --trim --widths 200,40,100
media second "$tmp/second.png"
media --check
shopt -s nullglob
files=(public/media/team/*)
[[ ${#files[@]} == 4 ]]
[[ $(magick identify -format '%wx%h' public/media/team/*.80.*.webp) == 80x60 ]]
cp media.blood "$tmp/before"
refused team-first "$tmp/second.png"
refused team/first package.blood
cmp media.blood "$tmp/before"
media --check

# A replacement prunes every obsolete width for that name only.
media team/first "$tmp/second.png"
files=(public/media/team/*)
[[ ${#files[@]} == 2 ]]
[[ -f "${files[0]}" && "${files[0]}" == *'.96.'* ]]
cmp public/media/second.*.webp public/media/team/first.*.webp
media --check

# Neither a broken pair nor an edited file can silently enter the list.
mv "${files[0]}" "$tmp/removed"
refused --check
mv "$tmp/removed" "${files[0]}"
printf x >>"${files[0]}"
refused --check
