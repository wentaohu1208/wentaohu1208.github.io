# Fonts

`name-kai.woff2` sets the Chinese part of the name (胡文韬) in a Kai (regular
script) face. It is a three-glyph subset (about 2 KB) of **LXGW WenKai TC**
Regular, which is licensed under the SIL Open Font License 1.1 (see `OFL.txt`).

The `@font-face` rule in `assets/css/global.css` limits it to those three
characters with `unicode-range`, so the Latin part of the name stays in Lato.

If the Chinese name changes, regenerate the subset from Google Fonts with the
new characters in `text=` (URL-encoded), then update `unicode-range`:

```bash
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
CSS=$(curl -s -A "$UA" "https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC&text=%E8%83%A1%E6%96%87%E9%9F%AC")
curl -s -A "$UA" -o name-kai.woff2 "$(echo "$CSS" | grep -o 'https://fonts.gstatic.com/[^)]*')"
```
