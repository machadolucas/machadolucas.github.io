DOOM v1.9 shareware
Created by id Software. Copyright (C) 1993–1995.

The free shareware release contains the first episode, Knee-Deep in the Dead.
The js-dos bundle includes the unchanged DOS game and documentation from the
original doom19s.zip, including its distribution notice. It adds DOSBox startup
and sound settings. The desktop icon uses id Software's original STFST00
status-bar graphic and PLAYPAL palette from DOOM1.WAD.

To regenerate doom.jsdos and face.png from a local copy of the original archive,
run this command from the site repository:

    python3 scripts/generate-doom.py /path/to/doom19s.zip

Original doom19s.zip MD5: 244d181457c9be5f28b91b488e67e042
The generator reads the archive without running the DOS installer.

js-dos runtime source

The site serves unmodified emulators@8.5.3 runtime files: emulators.js,
wdosbox.js, and wdosbox.wasm. Their source is available in
emulators-source.tar.gz, from upstream commit
e6f4e5449a5b17ae3ea0fdccfd453c8d299e9ea5. The included standard DOSBox
source submodule is pinned to 528578d5a6f76afd4d5ef4e722b5670826f1183a.
The archive includes source and build instructions for the standard DOSBox
worker and excludes the unrelated DOSBox-X submodule and game files.

Runtime license text: runtime/LICENSE.txt.
