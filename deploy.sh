#!/usr/bin/env bash
# Publish public/ to sss-visualizer.noii.cat: the sss-visualizer/ prefix of the
# sans-self-sites bucket, served by platform/sites in Sans-Self/Infrastructure.
set -euo pipefail
cd "$(dirname "$0")"

nix shell nixpkgs#rclone -c rclone sync --checksum --s3-no-check-bucket \
  --exclude .DS_Store --verbose public/ scaleway:sans-self-sites/sss-visualizer/
