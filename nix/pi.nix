# pi, pinned to one version.
#
# Upstream (earendil-works/pi) publishes a prebuilt tarball per platform, so
# this is a download plus a wrapper — no build, no toolchain drift. The version
# and the per-platform hashes come from flake.nix (piVersion / piAssets).
#
# To bump pi: change piVersion in flake.nix, put placeholders in piAssets, run
#   nix build path:.#pi --refresh
# and copy the four "got:" values back.
#
# Adapted from pi-flake (MIT, © ChauDucToan), which packages pi the same way.
{
  lib,
  stdenv,
  stdenvNoCC,
  makeWrapper,
  fetchurl,
  gitMinimal,
  nodejs,
  version,
  assets,
}:

let
  asset = assets.${stdenv.hostPlatform.system};
in

stdenvNoCC.mkDerivation {
  pname = "pi-coding-agent";
  inherit version;

  src = fetchurl {
    url = "https://github.com/earendil-works/pi/releases/download/v${version}/pi-${asset.platform}.tar.gz";
    hash = asset.hash;
  };

  nativeBuildInputs = [ makeWrapper ];

  dontConfigure = true;
  dontBuild = true;

  installPhase = ''
    runHook preInstall

    mkdir -p $out/lib/pi $out/bin
    cp -r . $out/lib/pi/
    chmod +x $out/lib/pi/pi

    # pi finds its package dir at <exe>/../lib/pi, so the binary must stay under
    # bin/; wrapProgram turns it into bin/.pi-real + bin/..pi-real-wrapped.
    mv $out/lib/pi/pi $out/bin/.pi-real

    # An extension that writes to stderr writes over the TUI, because stderr is
    # the same pty (billion-context's inline engine does exactly this). Keep
    # stderr out of the terminal for interactive runs, log it instead.
    # The wrapper sits at lib/pi/pi because pi-flake's own wrapper execs that
    # path directly; bin/pi is a symlink to it.
    cat > $out/lib/pi/pi <<'WRAPPER'
#!@shell@
real=@real@
log="''${XDG_STATE_HOME:-$HOME/.local/state}/pi/stderr.log"

# Exact pi tokens only: a prompt that mentions "-p" is still interactive.
skip=
mode=
positional=
for a in "$@"; do
  if [ -n "$skip" ]; then
    skip=
    if [ -n "$mode" ]; then
      mode=
      case "$a" in json | rpc) exec "$real" "$@" ;; esac
    fi
    continue
  fi
  case "$a" in
    --) break ;;
    -p | --print | --help | -h | --version | -v | --export) exec "$real" "$@" ;;
    --mode) skip=1; mode=await; continue ;;
    --agent-dir) skip=1; continue ;;
    -*) continue ;;
  esac
  [ -z "$positional" ] && positional="$a"
done
case "$positional" in
  install | remove | uninstall | update | list | auth | mcp) exec "$real" "$@" ;;
esac
[ -t 0 ] && [ -t 1 ] || exec "$real" "$@"
umask 077
mkdir -p "''${log%/*}" 2>/dev/null || exec "$real" "$@"
"$real" "$@" 2>>"$log"
rc=$?
if [ "$rc" -ne 0 ]; then
  printf '\npi exited %s; stderr in %s\n' "$rc" "$log"
fi
exit $rc
WRAPPER
    substituteInPlace $out/lib/pi/pi \
      --subst-var-by shell ${stdenv.shell} \
      --subst-var-by real $out/bin/.pi-real
    chmod +x $out/lib/pi/pi
    ln -s ../lib/pi/pi $out/bin/pi

    runHook postInstall
  '';

  postFixup = ''
    wrapProgram $out/bin/.pi-real \
      --set-default PI_DATA_DIR "$HOME/.local/share/pi" \
      --set-default PI_PACKAGE_DIR "$out/lib/pi" \
      --prefix PATH : ${lib.makeBinPath [ nodejs gitMinimal ]}${lib.optionalString stdenv.hostPlatform.isLinux " --prefix LD_LIBRARY_PATH : ${lib.makeLibraryPath [ stdenv.cc.cc.lib ]}"}
  '';

  meta = {
    description = "Terminal-based AI coding agent (pre-built, version pinned by pi_setup_303)";
    homepage = "https://github.com/earendil-works/pi";
    license = lib.licenses.mit;
    mainProgram = "pi";
    platforms = lib.platforms.unix;
  };
}
