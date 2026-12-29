---
title: How I built my own exam simulator
date: 2026-12-29
summary: Timed mock exams, essay marking and hands-free audio revision, all in one HTML file with no server. Here is how my exam simulator works.
image: /blog/exam-simulator-exam.webp
draft: true
---

Reading notes tells you what you've seen. An exam asks what you can remember, with a clock running. I wanted to revise under exam conditions, so I built a simulator and then made one for each of six courses.

This is a look at the Human-Computer Interaction one: 396 objective questions, 143 essay questions and a set of topic notes, all in a single HTML file.

![A timed mock exam, with the question on the left and a numbered answer sheet on the right](/blog/exam-simulator-exam.webp)

## It behaves like the real thing

Before each mock I choose the number of objective and essay questions, the time allowed and the study sessions to cover. Then the clock starts.

The answer sheet beside the question copies the paper kind. A bubble fills when I answer, and I can flag a question and come back to it. On a laptop, A to D picks an answer and the arrow keys move between questions.

Options are shuffled every time, so I can't pass by remembering that the answer was C:

```js
const makeQuestion = (q) => {
  const options = shuffle([q.correct, ...q.wrong]);
  return { ...q, options, answer: options.indexOf(q.correct) };
};
```

The timer stores the moment the exam ends instead of counting down. Browsers slow down timers in background tabs, so a simple countdown would drift. Comparing the end time with the clock can't.

## The score tells me what to study next

A percentage alone doesn't help much. The results page breaks the score down by study session and names every one below 60%.

![Results from a sample run: 81 percent overall, with a bar for each study session](/blog/exam-simulator-results.webp)

Every wrong answer also goes on a mistakes list. A question leaves that list only when I get it right, so the list becomes my revision plan.

## Essays needed a different approach

A computer can check option B. Judging a paragraph fairly is much harder, so the simulator doesn't pretend to. I type my answer, see it next to a model answer, and give myself a mark out of five. The scenario questions also list the points an examiner would look for.

The final grade is 60% objective and 40% essay.

## I can revise without looking

The essay bank reads itself aloud. Each question and answer plays three times by default, then the next one starts. I can change the speed, the voice and the number of repeats, or hide the answer text and test myself while I listen.

![The essay bank, with playback controls above a question and its model answer](/blog/exam-simulator-essays.webp)

It uses the speech feature already built into the browser, so there are no audio files to record or host. Long passages are the risk, because speech can stall partway through. The fix is to read one sentence at a time, with a time limit on each. If the browser never reports that a sentence has finished, playback moves on anyway.

## No server, no login

The simulator is plain HTML, CSS and JavaScript. Scores, mistakes and settings are saved in the browser. There is no account to create and no database to pay for.

The trade-off is that progress stays on one device. For a personal study tool, that was a fair price.

## What I'd take into client work

- **Copy what people already know.** An answer sheet needs no instructions, because every student has filled one in.
- **End on the next step.** "Revise session 6" is more useful than "81%".
- **Leave out what you don't need.** No server means nothing to maintain.

If you need a tool shaped around how you actually work, [tell me about it](/#contact).
