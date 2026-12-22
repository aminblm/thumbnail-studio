# Glossary

The language of Thumbnail Studio. A glossary only: how things work lives in the code.

## Thumbnail

The 1280×720 picture the app produces: one background with text layers on top. Fixed size in this version.

## Background

The picture behind the text. Either a **library background** or a **painted background**.

## Scene

One picture concept in the AniBG library, such as a classroom or a book café. A scene belongs to a **place** and comes in several **time variants**.

## Time variant

One rendering of a scene: `day`, `sunset` or `night`. The scene's `hero` time is the one shown as its cover.

## Library background

A time variant of a scene, picked from the AniBG library. Free, no key, hotlinkable.

## Painted background

A new picture made with the AniBG painter using the user's own API key and credits. Started as a **generation job**.

## Generation job

One request to paint a picture. It moves from `queued` to `running` to `done` (with an image) or `failed` (credits returned).

## Text layer

An independent piece of text on the thumbnail: its content, style (font, size, colour, outline, shadow, alignment) and position. Layers stack; the last one is drawn on top.

## Layer box

The rectangle a text layer occupies, derived from the measured size of its widest line and its line count. Used for selection, hit-testing and resize handles.

## Preset

A one-click bundle of text-layer style values: Hook, Highlight or Subtitle. Applying one only changes style, never content or position.

## Project

What is saved in the browser: the current background and all text layers.
