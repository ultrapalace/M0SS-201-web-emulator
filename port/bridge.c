#include "platform.h"

#define FLASH_BASE 0x20000
#define FLASH_SIZE 0x21000
#define DSP_BLOCK_SIZE 256
#define WEB_AUDIO_SIZE 128
#define SAMPLE_RATE 48000

static uint8_t flash_bytes[FLASH_SIZE];
static uint32_t flash_revision;
static double clock_us = 100000;
static bool reset_pending;
bool is_initial_boot;
extern struct pixel_t pixel_buf[64];
extern uint8_t button_state[NUM_BUTTONS], button_pushes[NUM_BUTTONS];
extern uint64_t button_time[NUM_BUTTONS], last_click;
extern bool encoder_pressed;
extern int cur_midi_chan;
extern DSP_All_Signals all_sigs_raw;
extern struct Param param_selected;
extern float *buf;

static uint16_t samples[DSP_BLOCK_SIZE * 2];
static float output_half[WEB_AUDIO_SIZE];
static int phase;

uint64_t bflb_mtimer_get_time_us(void) { return (uint64_t)clock_us; }
uint64_t bflb_mtimer_get_time_ms(void) { return bflb_mtimer_get_time_us() / 1000; }
void bflb_mtimer_delay_ms(int ms) { clock_us += 1000.0 * ms; }

static bool flash_contains(uint32_t addr, size_t n) {
    return addr >= FLASH_BASE && addr - FLASH_BASE <= FLASH_SIZE &&
        n <= FLASH_SIZE - (addr - FLASH_BASE);
}
int bflb_flash_read(uint32_t addr, void *dest, size_t n) {
    if (!flash_contains(addr, n)) return -1;
    memcpy(dest, flash_bytes + addr - FLASH_BASE, n);
    return 0;
}
int bflb_flash_write(uint32_t addr, const void *src, size_t n) {
    if (!flash_contains(addr, n)) return -1;
    memcpy(flash_bytes + addr - FLASH_BASE, src, n);
    flash_revision++;
    return 0;
}
int bflb_flash_erase(uint32_t addr, size_t n) {
    if (!flash_contains(addr, n)) return -1;
    memset(flash_bytes + addr - FLASH_BASE, 255, n);
    flash_revision++;
    return 0;
}
void GLB_SW_System_Reset(void) { reset_pending = true; }
void web_boot(void) {
    free(buf);
    dsp_init(DSP_BLOCK_SIZE);
    midi_clear();
    encoder_pressed = false;
    memset(button_state, 1, sizeof button_state);
    memset(button_pushes, 0, sizeof button_pushes);
    is_initial_boot = false;
    flash_init();
    param_selected = (struct Param){ .button = -1 };
    set_led_display(NULL, 0, 1, false);
    set_ui_mode(UI_MODE_PLAY);
    phase = 0;
}
void web_init(void) {
    memset(flash_bytes, 255, sizeof flash_bytes);
    web_boot();
}
float *web_audio(void) {
    if (reset_pending) {
        reset_pending = false;
        web_boot();
    }
    if (!phase) dsp_run(samples);
    for (int i = 0; i < WEB_AUDIO_SIZE; i++) {
        output_half[i] = (float)(int16_t)samples[2 * (phase * WEB_AUDIO_SIZE + i)] / 32768.0f;
    }
    phase ^= 1;
    clock_us += WEB_AUDIO_SIZE * 1000000.0 / SAMPLE_RATE;
    return output_half;
}
void web_button(int n, int down) {
    if (n < 0 || n >= NUM_BUTTONS) return;
    button_time[n] = (uint64_t)clock_us - 50001;
    button_state[n] = !down;
    process_buttons();
}
void web_turn(int up) { on_encoder(up != 0); }
void web_midi(int a, int b, int c) {
    if ((a >> 4) == 12 && b >= NUM_PRESETS) return;
    if ((a >> 4) == 11 && (b == 120 || b == 123)) {
        if (all_sigs_raw.midi_chan == MIDI_CHANNEL_OMNI || all_sigs_raw.midi_chan == (a & 15) + 1) midi_clear();
        return;
    }
    uint8_t msg[3] = {a, b, c};
    handle_midi(msg, 3);
}
void web_play(int down, int pitch, int velocity) {
    int ch = all_sigs_raw.midi_chan;
    web_midi((down ? 0x90 : 0x80) | (ch >= 1 && ch <= 16 ? ch - 1 : 0), pitch, velocity);
}
void web_panic(void) {
    midi_clear();
    encoder_pressed = false;
}
uint8_t *web_leds(void) {
    render_lights();
    return (uint8_t *)pixel_buf;
}
uint8_t *web_flash(void) { return flash_bytes; }
int web_flash_size(void) { return FLASH_SIZE; }
int web_revision(void) { return flash_revision; }
float web_cc(int n) {
    if (n == 0) return all_sigs_raw.midi_chan;
    struct CC *ccs = get_ccs();
    return n > 0 && n < NUM_CC && ccs[n].p ? *ccs[n].p : 0;
}
int web_selected(void) {
    struct Param p = get_param_selected();
    if (p.button < 0) return -1;
    if (p.cc) return p.button;
    if (p.alt && p.button == BUTTON_NUM_MIDI_CHAN) return 0;
    return get_cc(p.button, p.alt);
}
int web_slot(void) { return get_current_slot(); }
int web_channel(void) { return (int)all_sigs_raw.midi_chan; }
int web_load(int n) {
    if (n < 0 || n >= NUM_PRESETS || get_config()->empty[n]) return 0;
    load_preset(n);
    return 1;
}
void web_save(int n) {
    if (n >= 0 && n < NUM_PRESETS) save(n);
}
