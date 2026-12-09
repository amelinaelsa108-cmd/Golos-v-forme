const $ = s => document.querySelector(s);
let minutes = 5, remaining = 300, timer = null, audio = null, activeOscillators = [], playbackToken = 0;
const exercises = {
  breath: ["🌬️ Дыхание", "Спокойный вдох через нос и мягкий выдох на «с-с-с». Не выдыхай через силу.", "Для дыхания ноты не нужны 🌷"],
  lip: ["💋 Губная трель", "Расслабь губы и мягко сделай «бр-р-р». Не дави на звук.", "Поступенная гамма на губной трели"],
  scale: ["🎹 Поступенная гамма", "Пой на удобной высоте: до, ре, ми, фа, соль и обратно.", "До · Ре · Ми · Фа · Соль · Фа · Ми · Ре · До"],
  arp: ["🎶 Арпеджио", "Мягко пропой звуки аккорда вверх и вниз. Не форсируй верхние ноты.", "До · Ми · Соль · До · Соль · Ми · До"],
  hum: ["🌸 Мягкое мычание", "Сомкни губы и легко произнеси «м-м-м». Сохраняй свободную челюсть.", "Повторяй гамму на «м-м-м»"]
};
function updateClock() {
  $("#clock").textContent = `${String(Math.floor(remaining/60)).padStart(2,"0")}:${String(remaining%60).padStart(2,"0")}`;
}
function stopSound() {
  playbackToken++;
  activeOscillators.forEach(o => { try { o.stop(); } catch {} });
  activeOscillators = [];
}
function noteName(n) {
  return ["До","До♯","Ре","Ре♯","Ми","Фа","Фа♯","Соль","Соль♯","Ля","Ля♯","Си"][n%12] + (Math.floor(n/12)-1);
}
function playScale() {
  stopSound();
  const token = playbackToken, base = Number($("#key").value);
  const speed = [1.05,.72,.48][Number($("#speed").value)-1];
  const sequence = $("#exercises button.selected").dataset.ex === "arp" ? [0,4,7,12,7,4,0] : [0,2,4,5,7,5,4,2,0];
  $("#notes").textContent = sequence.map(n => noteName(base+n)).join(" · ");
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    sequence.forEach((step,i) => setTimeout(() => {
      if (token !== playbackToken) return;
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = "triangle";
      osc.frequency.value = 440 * Math.pow(2,(base+step-69)/12);
      gain.gain.setValueAtTime(.0001,audio.currentTime);
      gain.gain.linearRampToValueAtTime(.12,audio.currentTime+.04);
      gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+speed*.85);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(); osc.stop(audio.currentTime+speed*.9); activeOscillators.push(osc);
    }, i*speed*1000));
  } catch { $("#notes").textContent = "Не удалось включить звук в этом браузере."; }
}
function showExercise(key) {
  const d = exercises[key];
  $("#ex-title").textContent=d[0]; $("#ex-desc").textContent=d[1]; $("#notes").textContent=d[2];
  $("#play").textContent = key === "breath" ? "▶ Инструкция" : "▶ Послушать ноты";
}
$("#durations").addEventListener("click", e => {
  const b=e.target.closest("button[data-min]"); if(!b || timer) return;
  document.querySelectorAll("#durations button").forEach(x=>x.classList.remove("selected"));
  b.classList.add("selected"); minutes=Number(b.dataset.min); remaining=minutes*60; updateClock();
});
$("#exercises").addEventListener("click", e => {
  const b=e.target.closest("button[data-ex]"); if(!b) return;
  document.querySelectorAll("#exercises button").forEach(x=>x.classList.remove("selected"));
  b.classList.add("selected"); stopSound(); showExercise(b.dataset.ex);
});
$("#play").addEventListener("click", () => {
  const key=$("#exercises button.selected").dataset.ex;
  if(key==="breath") { $("#notes").textContent="Вдохни спокойно, затем мягко выдыхай на «с-с-с» 🌷"; return; }
  playScale();
});
$("#stop").addEventListener("click",()=>{stopSound();$("#notes").textContent="Пауза 🌸";});
$("#start").addEventListener("click",()=>{
  if(timer){clearInterval(timer);timer=null;$("#start").textContent="Продолжить";$("#status").textContent="Пауза 💗";return;}
  if(remaining<=0) remaining=minutes*60;
  $("#start").textContent="Пауза";
  $("#status").textContent="Ты молодец, продолжаем!";
  timer=setInterval(()=>{
    remaining--; updateClock();
    if(remaining<=0){clearInterval(timer);timer=null;$("#start").textContent="Ещё раз 🌸";$("#status").textContent="Ура! Распевка завершена! 🎉";}
  },1000);
});
$("#reset").addEventListener("click",()=>{
  clearInterval(timer);timer=null;remaining=minutes*60;updateClock();
  $("#start").textContent="Начать 🌸";$("#status").textContent="Начнём сначала";stopSound();
});
$("#speed").addEventListener("input",e=>$("#speed-label").textContent=["Медленно","Средне","Быстро"][Number(e.target.value)-1]);
$("#key").addEventListener("change",()=>{if($("#exercises button.selected").dataset.ex!=="breath")$("#notes").textContent="Тональность изменена 🌷";});
updateClock(); showExercise("breath");
if ("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
