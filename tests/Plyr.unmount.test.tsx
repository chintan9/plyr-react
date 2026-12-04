import * as React from "react";
import { fireEvent, render } from "@testing-library/react";
import { Plyr, PlyrOptions, PlyrSource } from "../src/index";

// These tests use the real Plyr (no jest.mock): the bug only shows up because
// Plyr moves the <video> into its own container, which a mock does not do.

// jsdom does not implement TextTrack or media loading; Plyr needs both to set up.
beforeAll(() => {
  if (!("TextTrack" in window)) {
    Object.defineProperty(window, "TextTrack", { value: class TextTrack {} });
  }
  jest
    .spyOn(window.HTMLMediaElement.prototype, "load")
    .mockImplementation(() => undefined);
  jest
    .spyOn(window.HTMLMediaElement.prototype, "pause")
    .mockImplementation(() => undefined);
});

afterAll(() => {
  jest.restoreAllMocks();
});

// Keep the tests offline: by default Plyr downloads its icon sprite from a CDN.
const OPTIONS: PlyrOptions = { loadSprite: false };

const video = (src: string): PlyrSource => ({
  type: "video",
  sources: [{ src, type: "video/mp4" }],
});

describe("<Plyr /> unmounting", () => {
  it("can be hidden while its parent stays mounted", () => {
    const App = () => {
      const [show, setShow] = React.useState(true);
      return (
        <section>
          <button onClick={() => setShow(false)}>Close</button>
          {show && <Plyr source={video("a.mp4")} options={OPTIONS} />}
        </section>
      );
    };
    const { getByText, container } = render(<App />);
    expect(container.querySelector(".plyr")).not.toBeNull();

    expect(() => fireEvent.click(getByText("Close"))).not.toThrow();
    expect(container.querySelector("section")).not.toBeNull();
    expect(container.querySelector("video")).toBeNull();
  });

  it("can be replaced by another element", () => {
    const App = () => {
      const [clip, setClip] = React.useState<string | null>("a.mp4");
      return (
        <section>
          <button onClick={() => setClip(null)}>Clear</button>
          {clip ? (
            <Plyr source={video(clip)} options={OPTIONS} />
          ) : (
            <p>No clip selected</p>
          )}
        </section>
      );
    };
    const { getByText } = render(<App />);

    expect(() => fireEvent.click(getByText("Clear"))).not.toThrow();
    expect(getByText("No clip selected")).toBeTruthy();
  });

  it("can be removed from a list while the other players stay", () => {
    const App = () => {
      const [clips, setClips] = React.useState(["a.mp4", "b.mp4"]);
      return (
        <section>
          <button onClick={() => setClips(["b.mp4"])}>Remove</button>
          {clips.map((clip) => (
            <Plyr key={clip} source={video(clip)} options={OPTIONS} />
          ))}
        </section>
      );
    };
    const { getByText, container } = render(<App />);
    expect(container.querySelectorAll("video")).toHaveLength(2);

    expect(() => fireEvent.click(getByText("Remove"))).not.toThrow();
    expect(container.querySelectorAll("video")).toHaveLength(1);
    expect(container.querySelectorAll(".plyr")).toHaveLength(1);
  });

  it("can be unmounted after its source changed", () => {
    const Player = ({ show, clip }: { show: boolean; clip: string }) => (
      <section>
        {show && <Plyr source={video(clip)} options={OPTIONS} />}
      </section>
    );
    const { rerender, container } = render(<Player show clip="a.mp4" />);
    rerender(<Player show clip="b.mp4" />);

    expect(() => rerender(<Player show={false} clip="b.mp4" />)).not.toThrow();
    expect(container.querySelector("section")?.childElementCount).toBe(0);
  });
});
