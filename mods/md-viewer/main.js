// Read-only Markdown: a pane with Raw and Preview, and the picker that fills it.
// A pane gets props {tab}; opened as an overlay (mod.open) it is the picker.
import { View } from "gpui-kit";
import { props } from "herdr";
import { Picker } from "./picker.js";
import { Viewer } from "./viewer.js";

export default class Markdown extends View {
  init(_props, cx) {
    const given = props() ?? {}; // init's own argument doesn't carry them.
    this.part = given.tab ? new Viewer(given) : new Picker(given);
    this.part.init(cx);
  }

  render(cx) {
    return this.part.render(cx);
  }
}
