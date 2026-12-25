import { addEmailSafeFallbacks } from "@/composables/canvas/compile/font-fallbacks";

// Compile gives web fonts (Brand kit fonts included) email-safe fallbacks, so an inbox
// that can't load the web font still shows a close match.

const styled = (fontFamily: string) =>
  `<td style="font-family: ${fontFamily}; font-size: 16px;">Hi</td>`;

describe("addEmailSafeFallbacks", () => {
  it("adds serif fallbacks to a serif web font", () => {
    expect(addEmailSafeFallbacks(styled("Fraunces, serif"))).toBe(
      styled("Fraunces, Georgia, 'Times New Roman', Times, serif")
    );
  });

  it("adds sans-serif fallbacks, quoting a name with spaces", () => {
    expect(addEmailSafeFallbacks(styled("'DM Sans', sans-serif"))).toBe(
      styled("'DM Sans', Helvetica, Arial, sans-serif")
    );
  });

  it("treats Google's display and handwriting categories as sans-serif", () => {
    expect(addEmailSafeFallbacks(styled("Lobster, display"))).toBe(
      styled("Lobster, Helvetica, Arial, sans-serif")
    );
  });

  it("adds monospace fallbacks to a monospace web font", () => {
    expect(addEmailSafeFallbacks(styled("'Space Mono', monospace"))).toBe(
      styled("'Space Mono', 'Courier New', Courier, monospace")
    );
  });

  it("leaves a stack that starts with an email-safe font alone", () => {
    const html = styled("Helvetica, Arial, sans-serif !important");
    expect(addEmailSafeFallbacks(html)).toBe(html);
    expect(addEmailSafeFallbacks(styled("Georgia, serif"))).toBe(
      styled("Georgia, serif")
    );
  });

  it("is stable when run twice", () => {
    const once = addEmailSafeFallbacks(styled("Fraunces, serif"));
    expect(addEmailSafeFallbacks(once)).toBe(once);
  });

  it("rewrites every declaration, in style attributes and style blocks", () => {
    const html =
      `<style>.m1 { font-family: Fraunces, serif !important; }</style>` +
      styled("Fraunces, serif") +
      styled("'DM Sans', sans-serif");
    expect(addEmailSafeFallbacks(html)).toBe(
      `<style>.m1 { font-family: Fraunces, Georgia, 'Times New Roman', Times, serif !important; }</style>` +
        styled("Fraunces, Georgia, 'Times New Roman', Times, serif") +
        styled("'DM Sans', Helvetica, Arial, sans-serif")
    );
  });
});
