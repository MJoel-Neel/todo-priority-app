import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom n'implémente pas l'ouverture des boîtes de dialogue (absent en environnement Node).
if (typeof HTMLDialogElement !== "undefined") {
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
}

// jsdom n'implémente pas Blob.text(), disponible dans tous les navigateurs ciblés.
if (typeof Blob !== "undefined") {
  Blob.prototype.text ??= function (this: Blob) {
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(this);
    });
  };
}

afterEach(() => {
  cleanup();
  globalThis.localStorage?.clear();
});
