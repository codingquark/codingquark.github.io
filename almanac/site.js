function switchButtons(selector, show) {
  const buttons = document.querySelectorAll(selector);
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    buttons.forEach(other => other.setAttribute("aria-pressed", String(other === button)));
    show(button, index);
  }));
}

switchButtons(".views button", button => {
  const id = button.getAttribute("aria-controls");
  document.querySelectorAll(".screen img").forEach(img => {
    img.hidden = img.id !== id;
  });
});

// The tour uses matching desktop captures, including the app’s real red palette.
const night = document.querySelector("#night");
const views = Array.from(document.querySelectorAll(".screen img"), image => ({
  image, standard: image.src, description: image.alt
}));
night.hidden = false;
night.addEventListener("click", () => {
  const enabled = night.getAttribute("aria-checked") !== "true";
  night.setAttribute("aria-checked", String(enabled));
  for (const { image, standard, description } of views) {
    image.src = enabled ? image.dataset.night : standard;
    image.alt = enabled ? description + " in red night mode" : description;
  }
});

// Fixed examples from the packaged CLI. No shell or remote calls.
const command = document.querySelector(".output code");
const result = document.querySelector(".output pre");
const moon = result.cloneNode(true);
const examples = [
  [command.textContent, moon],
  ["./almanac --date 2026-12-21 --lat 22.57 --lon 88.36 --day-length --solar-noon --civil-twilight --compact",
   "2026-12-21: waxing gibbous, 90.7% illuminated at 12:00 UTC, 42.3° above horizon\nsunrise 00:42 UTC, sunset 11:27 UTC\ncivil dawn 00:17 UTC, civil dusk 11:52 UTC\nday length 10h 45m\nsolar noon 06:05 UTC, sun 44.0 degrees above the horizon"],
  ["./almanac --date 2026-12-21 --next-moon full",
   "2026-12-24: full moon (daily estimate at noon UTC)"]
];
const copy = document.querySelector("#copy");
// Keep each option with its value when commands wrap on narrow screens.
function showCommand(line) {
  command.replaceChildren();
  for (const part of line.split(/ (?=--)/)) {
    if (command.childNodes.length) command.append(" ");
    const group = document.createElement("span");
    group.textContent = part;
    command.append(group);
  }
}
showCommand(command.textContent);
let notice;
switchButtons(".examples button", (_, index) => {
  const [line, output] = examples[index];
  showCommand(line);
  if (output === moon) result.replaceChildren(...moon.cloneNode(true).childNodes);
  else result.textContent = output;
  copy.textContent = "Copy command";
});
copy.addEventListener("click", async () => {
  clearTimeout(notice);
  try {
    await navigator.clipboard.writeText(command.textContent);
    copy.textContent = "Copied!";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(command);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    copy.textContent = "Selected for copying";
  }
  notice = setTimeout(() => { copy.textContent = "Copy command"; }, 2300);
});

// An original, quiet eight-bar loop. Audio is created only on request.
const sound = document.querySelector("#sound");
if (window.AudioContext) sound.hidden = false;
let music;
function song() {
  const context = new AudioContext();
  const beat = .42;
  const buffer = context.createBuffer(1, Math.round(64 * beat * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  function note(at, midi, length, volume) {
    const start = Math.round(at * beat * context.sampleRate);
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    for (let i = start; i < samples.length; i++) {
      const t = (i - start) / context.sampleRate;
      if (t >= length) break;
      const phase = 2 * Math.PI * frequency * t;
      const envelope = Math.min(t * 48, 1) * (1 - t / length) ** 2;
      samples[i] += volume * envelope * (Math.sin(phase) + .16 * Math.sin(3 * phase));
    }
  }
  const chords = [[48,55,64,71],[43,55,62,69],[45,52,60,67],[41,53,60,67]];
  const tune = [[76,79,83],[81,79,74],[72,76,79],[76,74,72],[79,83,86],[88,86,83],[81,79,76],[74,76,72]];
  tune.forEach(([a,b,c], bar) => {
    const offset = bar * 8;
    chords[bar % 4].forEach((pitch, i) => note(offset + i, pitch, 2.8, .052));
    note(offset + 1, a, 1.6, .058);
    note(offset + 3, b, 1.4, .054);
    note(offset + 5, c, 1.25, .049);
  });
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(context.destination);
  source.start();
  return context;
}
function stopMusic() {
  if (music) music.close();
  music = null;
  sound.setAttribute("aria-pressed", "false");
  sound.title = "Play music";
}
sound.addEventListener("click", () => {
  if (music) return stopMusic();
  music = song();
  music.resume().catch(stopMusic);
  sound.setAttribute("aria-pressed", "true");
  sound.title = "Stop music";
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopMusic();
});

// Keep the first-launch instructions shareable even when the disclosure is closed.
function showMacHelp() {
  if (location.hash === "#mac-help") {
    const help = document.querySelector("#mac-help");
    help.open = true;
    help.scrollIntoView();
  }
}
showMacHelp();
window.addEventListener("hashchange", showMacHelp);
document.querySelector('a[href="#mac-help"]').addEventListener("click", showMacHelp);
