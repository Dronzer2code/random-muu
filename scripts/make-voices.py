"""Records every caller line with the open Kokoro-82M voices (Apache 2.0), offline.
usage: python make-voices.py <lines.json> <model dir> <out dir> <part> <parts>"""
import json, os, re, sys
import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()

def words(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + words(n % 100))
    return words(n // 1000) + ' thousand' + ('' if n % 1000 == 0 else ' ' + words(n % 1000))

digits = lambda s: ' '.join(ONES[int(c)] for c in s)
SAY = {'OTP': 'O T P', 'PIN': 'pin', 'SIM': 'sim', 'ID': 'I D', 'beta': 'bayta', 'Maa': 'Mah', 'Chhata': 'Chaata',
       'Ira': 'Eera', 'Mbps': 'megabit', 'am': None, 'RECEIVE': 'receive'}

def spoken(t):
    t = re.sub(r'([A-Z])([A-Z])-(\d{4})', lambda m: f'{m[1]} {m[2]}, {digits(m[3])}', t)
    t = re.sub(r'₹([\d,]+)', lambda m: words(int(m[1].replace(',', ''))) + ' rupees', t)
    t = re.sub(r'(\d+) (March|May|December) (\d\d)(\d\d)', lambda m: f'{words(int(m[1]))} {m[2]}, {words(int(m[3]))} {words(int(m[4]))}', t)
    t = re.sub(r'the (\d+) December', lambda m: 'the ' + {'28': 'twenty eighth', '24': 'twenty fourth'}[m[1]] + ' of December', t)
    t = re.sub(r'(\d+) (am|pm)', lambda m: f'{words(int(m[1]))} {"A" if m[2] == "am" else "P"} M', t)
    t = re.sub(r'ends in (\d{4})', lambda m: 'ends in ' + digits(m[1]), t)
    t = re.sub(r'\d+', lambda m: words(int(m[0])), t)
    return re.sub(r'\b(' + '|'.join(k for k, v in SAY.items() if v) + r')\b', lambda m: SAY[m[1]], t)

def telephone(x, rate, low, high):
    """Narrow band like a phone line, a little drive, even loudness."""
    f = np.fft.rfftfreq(len(x), 1 / rate)
    gain = 1 / np.sqrt(1 + (low / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / high) ** 8)
    y = np.fft.irfft(np.fft.rfft(x) * gain, len(x))
    y = np.tanh(y / (np.sqrt(np.mean(y ** 2)) + 1e-6) * 0.16 * 1.5) / 1.3
    return y * min(1, 0.92 / np.max(np.abs(y)))

def main():
    lines, model, out, part, parts = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
    todo = json.load(open(lines, encoding='utf-8'))[part::parts]
    os.makedirs(out, exist_ok=True)
    opts = ort.SessionOptions(); opts.intra_op_num_threads = 3
    session = ort.InferenceSession(os.path.join(model, 'kokoro-v1.0.onnx'), opts, providers=['CPUExecutionProvider'])
    k = Kokoro.from_session(session, os.path.join(model, 'voices-v1.0.bin'))
    total = 0
    for l in todo:
        path = os.path.join(out, l['id'] + '.mp3')
        if os.path.exists(path): continue
        audio, rate = k.create(spoken(l['text']), voice=l['voice'], speed=1.08, lang='en-gb' if l['voice'][0] in 'bh' else 'en-us')
        video = l['voice'] in ('hm_omega', 'af_bella')
        y = telephone(np.asarray(audio, dtype=np.float64), rate, 120 if video else 260, 7000 if video else 3900)
        sf.write(path, y.astype(np.float32), rate, format='MP3', subtype='MPEG_LAYER_III', compression_level=0.75, bitrate_mode='VARIABLE')
        total += len(y) / rate
    print(f'part {part}: {len(todo)} lines, {total:.0f} s')

if __name__ == '__main__': main()
