#!/usr/bin/env bash

set -euo pipefail

# Configure shell command history to persist in /commandhistory
mkdir -p /commandhistory
touch /commandhistory/.bash_history
chown -R $(id -u):$(id -g) /commandhistory

SNIPPET="export PROMPT_COMMAND='history -a' && export HISTFILE=/commandhistory/.bash_history"
echo "$SNIPPET" >> "/home/$(whoami)/.bashrc"

# Install Claude CLI
bash /workspaces/dnd354ever/.devcontainer/install-claude.sh
