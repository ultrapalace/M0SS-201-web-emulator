#!/bin/sh
set -eu
python3 port/prepare.py
python3 port/metadata.py
"${EMCC:-emcc}" port/bridge.c port/generated/*.c \
    vendor/firmware/dsp/interface.c vendor/firmware/dsp/biquad.c vendor/firmware/dsp/wavefolder.c \
    -Ivendor/firmware/dsp -O2 -Wno-header-guard -ffp-contract=off -fwrapv -fgnu89-inline \
    -s MODULARIZE=1 -s EXPORT_ES6=1 -s ENVIRONMENT='web,worker,node' \
    -s EXPORTED_RUNTIME_METHODS='["HEAPF32","HEAPU8"]' -s FILESYSTEM=0 \
    -s EXPORTED_FUNCTIONS='["_web_init","_web_boot","_web_audio","_web_button","_web_turn","_web_midi","_web_play","_web_panic","_web_leds","_web_flash","_web_flash_size","_web_revision","_web_cc","_web_selected","_web_slot","_web_channel","_web_load","_web_save","_get_ui_mode"]' \
    -o dist/engine/moss.js
