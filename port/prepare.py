"""Generate host-compatible translation units from the pinned firmware."""
from pathlib import Path
import re

src = Path("vendor/firmware")
out = Path("port/generated")
out.mkdir(exist_ok=True)

def remove(source, name):
    match = re.search(r"^(?:static )?void " + name + r"\([^)]*\)\s*\{", source, re.M)
    assert match, name
    end = match.end()
    depth = 1
    while depth:
        depth += (source[end] == "{") - (source[end] == "}")
        end += 1
    return source[:match.start()] + source[end:]

def source(name):
    return re.sub(r"^#include.*\n", "", (src / name).read_text(), flags=re.M)

def write(name, code, header="../platform.h"):
    (out / name).write_text(f'#include "{header}"\n' + code)

code = source("midi.c").split("static void uart_receive_isr")[0]
code = re.sub(r"^(?:static struct bflb_device_s \*uart0;|QueueHandle_t uart_queue;).*$", "", code, flags=re.M)
# The target tolerates a load from address zero. WebAssembly requires a valid pointer.
code = code.replace("*(CCs[i].p) = CCs[i].init;", "if (CCs[i].p) *CCs[i].p = CCs[i].init;")
code = code.replace("note_lifo[note_lifo_p++] = note;", "if (note_lifo_p == 128) remove_note(note_lifo[0]);\n    note_lifo[note_lifo_p++] = note;", 1)
code = code.replace("void push_note", "void remove_note(uint8_t note);\n\nvoid push_note", 1)
code = code.replace("i< note_lifo_p; i++){\n        note_lifo[i]", "i + 1 < note_lifo_p; i++){\n        note_lifo[i]")
write("midi.c", code)

code = source("gpio.c")
for name in ["mux_gpio_init", "connected_buttons_init", "read_buttons", "buttons_init"]:
    code = remove(code, name)
code = code.replace("    read_buttons();", "")
code = code.replace("static void process_buttons()", "void process_buttons()")
code = code.replace('            printf("value: %.2f\\n", *get_ccs()[i].p);', "")
# ALT + WAV selects glide. Consume the WAV press so its release doesn't
# also cycle the main oscillator waveform.
code = code.replace("if (btn_idx == 22) os1_wav_consumed = false;",
                    "if (btn_idx == 22) os1_wav_consumed = alt_held();")
write("gpio.c", code)

code = source("encoder.c").split("void process_encoder")[0]
code = code.replace("QueueHandle_t event_queue;", "").replace("static void on_encoder", "void on_encoder")
# Fine tune and transpose are unbound in the 201 source.
code = code.replace("if(encoder_pressed){", "if (encoder_pressed && !sigs->transpose) return;\n        if (!encoder_pressed && !sigs->fine_tune) return;\n        if(encoder_pressed){", 1)
write("encoder.c", code)

code = remove(remove(source("rgb_led.c"), "encode_rgb"), "update_leds")
code = re.sub(r"^static ATTR_.*\n", "", code, flags=re.M)
write("rgb_led.c", code)
write("flash.c", source("flash.c").replace("struct Sel *altsels", "struct AltSel *altsels"))
write("dsp.c", source("dsp.c"))
code = (src / "dsp/synth.c").read_text().replace('#include "bflb_gpio.h"\n', "")
# Smoothing approaches unity without reaching it. Snap the final fraction of
# the recall range to full hold while retaining the existing PRNG sequence.
recall = "float recall = CLAMP(fb_dests.rcl * 1.01f, 0.0f, 1.0f);"
overwrite = "if (fb_dests.rcl <= randf()) sg_state.arr[sg_state.idx] = randf();"
assert code.count(recall) == code.count(overwrite) == 1
code = code.replace(recall, "float recall = fb_dests.rcl >= 0.9999f ? 1.0f : fb_dests.rcl;")
code = code.replace(overwrite, "if (randf() >= recall && recall < 1.0f) sg_state.arr[sg_state.idx] = randf();")
(out / "synth.c").write_text(code)
