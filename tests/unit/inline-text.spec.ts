/**
 * @jest-environment jsdom
 */
import * as cheerio from "cheerio";
import { emit } from "@/composables/canvas/compile/emit";
import {
  CANVAS_ROOT_ID,
  isInlineFormattedText,
  measureCanvas,
  sanitizeInlineHtml,
} from "@/composables/canvas/compile/measure";

// Text with line breaks or inline formatting must reach the compiled HTML. Measurement used
// to treat any child element (a <br> included) as a container, recurse, measure nothing and
// drop the whole text (backlog 26). jsdom has no layout engine, so every element is given a
// non-empty box here; that is enough for measurement to classify and read the elements.

const fragment = (html: string): Element => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div;
};

describe("inline formatted text", () => {
  describe("isInlineFormattedText", () => {
    it("accepts a text with line breaks and inline phrasing", () => {
      expect(isInlineFormattedText(fragment("CANVAS X<br>COMME"))).toBe(true);
      expect(
        isInlineFormattedText(
          fragment("Save <strong>20%</strong> <em>now</em>")
        )
      ).toBe(true);
      expect(
        isInlineFormattedText(fragment('<span><a href="#">nested</a></span>'))
      ).toBe(true);
    });

    it("leaves an id'd inline element that is the whole text to be measured alone", () => {
      expect(
        isInlineFormattedText(fragment('<a id="link" href="#">Call us</a>'))
      ).toBe(false);
      expect(
        isInlineFormattedText(fragment('Call <a id="link" href="#">us</a>'))
      ).toBe(true);
    });

    it("rejects layout children and plain text", () => {
      expect(isInlineFormattedText(fragment("plain"))).toBe(false);
      expect(isInlineFormattedText(fragment("<div>block</div>"))).toBe(false);
      expect(
        isInlineFormattedText(fragment('<span><img src="x"></span>'))
      ).toBe(false);
    });
  });

  describe("sanitizeInlineHtml", () => {
    it("keeps allowed tags, drops attributes and escapes text", () => {
      const html = sanitizeInlineHtml(
        fragment(
          '<strong class="x" onclick="evil()">A &amp; B</strong><br><em style="color:red">c &lt;d&gt;</em>'
        )
      );
      expect(html).toBe("<strong>A &amp; B</strong><br /><em>c &lt;d&gt;</em>");
    });

    it("keeps safe link targets only", () => {
      expect(
        sanitizeInlineHtml(fragment('<a href="https://x.test/?a=1&b=2">go</a>'))
      ).toBe('<a href="https://x.test/?a=1&amp;b=2">go</a>');
      expect(
        sanitizeInlineHtml(fragment('<a href="javascript:alert(1)">go</a>'))
      ).toBe("<a>go</a>");
    });

    it("unwraps disallowed tags to their text and trims edge breaks", () => {
      expect(
        sanitizeInlineHtml(fragment("<br> one <script>bad()</script><br>"))
      ).toBe("one bad()");
    });
  });

  describe("measure → emit", () => {
    let rectSpy: jest.SpyInstance;

    beforeEach(() => {
      rectSpy = jest
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(
          () =>
            ({
              left: 0,
              top: 0,
              right: 600,
              bottom: 40,
              x: 0,
              y: 0,
              width: 600,
              height: 40,
              toJSON: () => ({}),
            } as DOMRect)
        );
    });

    afterEach(() => {
      rectSpy.mockRestore();
      document.body.innerHTML = "";
    });

    const compileCanvas = (inner: string): string => {
      document.body.innerHTML = `<div id="${CANVAS_ROOT_ID}">${inner}</div>`;
      const tree = measureCanvas(document);
      expect(tree).not.toBeNull();
      return emit(tree as NonNullable<typeof tree>);
    };

    it("keeps a text that contains <br>, with its line breaks", () => {
      const html = compileCanvas(
        '<div id="cta1_title">CANVAS X<br>COMME des GARÇONS</div>'
      );
      const $ = cheerio.load(html);
      const title = $("#cta1_title");
      expect(title.length).toBe(1);
      expect(title.text()).toContain("CANVAS X");
      expect(title.text()).toContain("COMME des GARÇONS");
      expect(title.find("br").length).toBe(1);
    });

    it("keeps a text with paragraph breaks", () => {
      const html = compileCanvas(
        '<p id="body">We came.<br><br>We launched.</p>'
      );
      const $ = cheerio.load(html);
      expect($("#body").find("br").length).toBe(2);
      expect($("#body").text()).toContain("We launched.");
    });

    it("keeps a text that contains <strong>, with the bold", () => {
      const html = compileCanvas(
        '<p id="offer">Save <strong>20%</strong> today</p>'
      );
      const $ = cheerio.load(html);
      expect($("#offer").text()).toContain("Save 20% today");
      expect($("#offer strong").text()).toBe("20%");
    });

    it("still treats layout children as a container", () => {
      const html = compileCanvas(
        '<div id="wrap"><p id="a">One</p><p id="b">Two</p></div>'
      );
      const $ = cheerio.load(html);
      expect($("#a").text()).toBe("One");
      expect($("#b").text()).toBe("Two");
    });
  });
});
