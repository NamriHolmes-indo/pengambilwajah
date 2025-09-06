export function changeBackgroundSequence() {
  const colors = ["white", "green", "yellow", "blue", "red", "black", "white"];
  let index = 0;

  function nextColor() {
    document.body.style.backgroundColor = colors[index];
    index++;
    if (index < colors.length) {
      setTimeout(nextColor, 1000);
    }
  }

  nextColor();
}
