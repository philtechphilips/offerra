/* The handwriting font only has western European letters. Names like Ṣolá or Adéyẹmí would fall back to
   another font halfway through, so the dot below is taken off here and drawn on again underneath. */

export type ScriptLetter = { char: string; dot: boolean };

export function scriptLetters(name: string): ScriptLetter[] {
    return (name.normalize("NFC").match(/\P{M}\p{M}*/gu) ?? []).map((letter) => {
        const parts = letter.normalize("NFD");
        const plain = parts.replace(/\u0323/g, "").normalize("NFC");
        return { char: [...plain].every((c) => c.codePointAt(0)! <= 0xff) ? plain : parts[0], dot: parts.includes("\u0323") };
    });
}

/** A name in the signature hand, as a PNG. */
export async function writeSignature(name: string) {
    const size = 160;
    const font = `400 ${size}px "Mrs Saint Delafield"`;
    const letters = scriptLetters(name);
    const text = letters.map((l) => l.char).join("");
    await document.fonts.load(font, text);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.font = font;
    canvas.width = Math.ceil(context.measureText(text).width) + size;
    canvas.height = size * 2.4;
    context.font = font;
    context.fillStyle = "rgb(14, 26, 60)";
    const [left, baseline] = [size / 2, size * 1.45];
    context.fillText(text, left, baseline);
    let before = "";
    for (const { char, dot } of letters) {
        if (dot) {
            const x = left + context.measureText(before).width + context.measureText(char).width * 0.4;
            context.beginPath();
            context.ellipse(x, baseline + size * 0.17, size * 0.026, size * 0.022, 0, 0, Math.PI * 2);
            context.fill();
        }
        before += char;
    }
    return canvas.toDataURL("image/png");
}
