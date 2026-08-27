import { describe, it, expect } from "vitest";
import {
  WHEEL_COLORS,
  labelFor,
  labelLayout,
  landedIndex,
  parseTopicInput,
  pickIndex,
  showsLabels,
  sliceAngle,
  sliceCenter,
  sliceColor,
  slicePath,
  spinTarget,
} from "@/lib/dibattitino-wheel";

describe("sliceAngle", () => {
  it("divide il cerchio fra gli argomenti", () => {
    expect(sliceAngle(4)).toBe(90);
    expect(sliceAngle(1)).toBe(360);
  });
  it("ruota vuota → spicchio unico", () => expect(sliceAngle(0)).toBe(360));
});

describe("sliceCenter", () => {
  it("è il centro geometrico dello spicchio", () => {
    expect(sliceCenter(0, 4)).toBe(45);
    expect(sliceCenter(3, 4)).toBe(315);
  });
  it("con un solo argomento sta in alto, così l'etichetta resta dritta", () =>
    expect(sliceCenter(0, 1)).toBe(0));
});

describe("sliceColor", () => {
  it("cicla sui pastelli del design system", () => {
    expect(sliceColor(0, 5)).toBe("lavender");
    expect(sliceColor(4, 5)).toBe("coral");
  });
  it("spicchi adiacenti hanno colori diversi, anche fra ultimo e primo", () => {
    for (let count = 2; count <= 30; count++) {
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count;
        expect(sliceColor(i, count)).not.toBe(sliceColor(next, count));
      }
    }
  });
  it("usa solo i colori dichiarati", () => {
    for (let i = 0; i < 20; i++)
      expect(WHEEL_COLORS).toContain(sliceColor(i, 20));
  });
});

describe("spinTarget", () => {
  it("ferma la ruota sullo spicchio scelto", () => {
    for (const count of [1, 2, 3, 5, 7, 12]) {
      for (let i = 0; i < count; i++) {
        expect(landedIndex(spinTarget(0, i, count), count)).toBe(i);
      }
    }
  });
  it("tiene conto dello scarto casuale senza sbagliare spicchio", () => {
    for (const jitter of [-0.4, -0.2, 0, 0.2, 0.4]) {
      expect(landedIndex(spinTarget(0, 3, 8, { jitter }), 8)).toBe(3);
    }
  });
  it("gira sempre in avanti, anche partendo da una rotazione qualsiasi", () => {
    let rotation = 137.4;
    for (let n = 0; n < 10; n++) {
      const next = spinTarget(rotation, n % 6, 6);
      expect(next).toBeGreaterThan(rotation + 360);
      expect(landedIndex(next, 6)).toBe(n % 6);
      rotation = next;
    }
  });
  it("fa almeno i giri richiesti", () => {
    expect(spinTarget(0, 0, 4, { turns: 3 })).toBeGreaterThanOrEqual(3 * 360);
  });
  it("ruota vuota → rotazione invariata", () => expect(spinTarget(90, -1, 0)).toBe(90));
});

describe("pickIndex", () => {
  it("resta dentro i limiti anche col random al massimo", () => {
    expect(pickIndex(5, () => 0)).toBe(0);
    expect(pickIndex(5, () => 0.999999)).toBe(4);
    expect(pickIndex(5, () => 1)).toBe(4);
  });
  it("ruota vuota → nessun indice", () => expect(pickIndex(0)).toBe(-1));
});

describe("slicePath", () => {
  it("un solo argomento → cerchio pieno (due archi)", () => {
    const d = slicePath(200, 200, 190, 0, 360);
    expect(d.match(/A/g)).toHaveLength(2);
    expect(d).not.toContain("L");
  });
  it("spicchio normale → settore col vertice al centro", () => {
    const d = slicePath(200, 200, 190, 0, 90);
    expect(d.startsWith("M 200 200")).toBe(true);
    expect(d).toContain("A 190 190 0 0 1");
  });
  it("spicchio oltre il mezzo giro → large-arc", () => {
    expect(slicePath(200, 200, 190, 0, 240)).toContain("A 190 190 0 1 1");
  });
});

describe("etichette", () => {
  it("pochi spicchi → testo lungo il bordo (il vincente si legge dritto)", () => {
    expect(labelLayout(3)?.mode).toBe("tangential");
    expect(labelLayout(6)?.mode).toBe("tangential");
  });
  it("spicchi stretti → testo dal bordo verso il centro", () => {
    expect(labelLayout(7)?.mode).toBe("radial");
    expect(labelLayout(24)?.mode).toBe("radial");
  });
  it("più spicchi = meno caratteri e corpo più piccolo", () => {
    const few = labelLayout(3)!, mid = labelLayout(9)!, many = labelLayout(16)!;
    expect(few.fontSize).toBeGreaterThan(mid.fontSize);
    expect(mid.fontSize).toBeGreaterThan(many.fontSize);
    expect(few.maxChars).toBeGreaterThan(many.maxChars);
  });
  it("oltre 24 spicchi → nessuna etichetta", () => expect(labelLayout(25)).toBeNull());

  it("accorcia i testi lunghi", () => {
    const label = labelFor("Le auto elettriche non salveranno il pianeta", 10);
    expect(label.endsWith("…")).toBe(true);
    expect(label.length).toBeLessThanOrEqual(14);
  });
  it("lascia intatti i testi corti", () =>
    expect(labelFor("Sport", 10)).toBe("Sport"));
  it("con troppi spicchi la ruota resta muta", () => {
    expect(showsLabels(24)).toBe(true);
    expect(showsLabels(25)).toBe(false);
  });
});

describe("parseTopicInput", () => {
  it("una riga = un argomento", () =>
    expect(parseTopicInput("Uno\nDue\nTre")).toEqual(["Uno", "Due", "Tre"]));
  it("scarta righe vuote e normalizza gli spazi", () =>
    expect(parseTopicInput("  Uno   spazio \n\n  \n Due ")).toEqual([
      "Uno spazio",
      "Due",
    ]));
  it("scarta i doppioni ignorando le maiuscole", () =>
    expect(parseTopicInput("Sport\nsport\nSPORT")).toEqual(["Sport"]));
  it("taglia gli argomenti troppo lunghi", () => {
    const [only] = parseTopicInput("x".repeat(300));
    expect(only).toHaveLength(140);
  });
  it("testo vuoto → nessun argomento", () =>
    expect(parseTopicInput("   \n  ")).toEqual([]));
});
