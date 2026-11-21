+++
title = "Composer"
description = "A chat-style text area that grows to a limit, sends on Enter, respects input methods, and never sends while it should not."
weight = 6
[extra]
status = "draft"
adapters = ["core"]
files = ["core.css", "core.js", "examples/basic.html"]
depends_on = ["shell"]
demo = "/patterns/composer/examples/basic.html"
demo_height = 440
demo_hint = "Write a few lines with Shift+Enter, then send with Enter. While the pretend reply is pending, sending is blocked."
[[extra.keyboard]]
keys = "Enter"
context = "In the field"
effect = "Sends, if the send button is enabled"
[[extra.keyboard]]
keys = "Shift Enter"
context = "In the field"
effect = "Inserts a line break"
[[extra.keyboard]]
keys = "Enter"
context = "While composing with an input method"
effect = "Confirms the candidate; never sends"
[[extra.events]]
name = "composer-send"
detail = "{ text, clear }"
cancelable = true
when = "A message is being sent. Prevent it to keep the text and handle sending yourself"
+++

## Why it looks like this

The composer is where people spend their attention, so it stays out of the way: a soft rounded field pinned in the shell's footer, growing line by line as you write, up to 160 px, then scrolling. Enter sends because that is what chat has taught everyone; Shift+Enter makes a new line.

Enter is also how people writing Japanese, Chinese or Korean confirm a word from their input method. That Enter must never send a half-finished message, so the composer ignores Enter during composition, including the late Enter some browsers report right after composition ends.

The send button is the single gate. It is disabled while the field is empty and while the form is busy, and nothing is sent while it is disabled: not by Enter, not by a script calling `requestSubmit()`.

## Anatomy

```html
<form class="ws-composer" data-ws-composer>
  <textarea class="ws-composer__input" name="message" rows="1"
            placeholder="Message…" aria-label="Message"></textarea>
  <div class="ws-composer__actions">
    <button class="ws-icon-button" type="button" aria-label="Attach a file">…</button>
    <button class="ws-composer__send" type="submit" aria-label="Send" disabled>…</button>
  </div>
</form>
```

## Script

```js
const composer = init().composer[0];   // or attachComposer(form)

form.addEventListener('woodside:composer-send', async (event) => {
  composer.setBusy(true);              // aria-busy: sending is blocked until the reply is in
  await sendMessage(event.detail.text);
  composer.setBusy(false);
});
```

Without an `action` attribute, the composer clears the field after a send. With one, the form posts normally and the composer marks it busy at once.

Growth uses CSS `field-sizing: content` where the browser has it and a small script elsewhere.

## Adapting it

- **Change** the maximum height (`--ws-size-composer-max`), the actions and the placeholder.
- **Keep** the input-method guard and the single gate. These are the two most common ways a home-made composer loses people's messages.
