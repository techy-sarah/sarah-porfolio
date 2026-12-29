---
title: How I built my own exam simulator
date: 2026-12-29
updated: 2026-12-30
summary: Timed mocks, scenario questions and audio that reads each question and its answer aloud, all in one HTML file. Here is how my exam simulator works.
image: /blog/exam-simulator-exam.webp
---

Reading notes tells you what you've seen. An exam asks what you can remember, with a clock running. I wanted to revise under exam conditions, so I built a simulator and then made one for each of six courses.

This is a look at the Human-Computer Interaction one: 396 objective questions, 143 essay questions and 32 topic notes, all in a single HTML file. It sets timed mocks, asks scenario questions, and reads questions and answers aloud.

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

## Scenario questions test understanding

Definitions are the easy part. Final-year exams describe a situation and ask what you would do about it, so 139 of the questions are scenarios: 96 objective and 43 essay.

One describes a hospital form that lets doctors type any number as a dose, then asks how to make it safer and what could go wrong with the fix. You can't answer that by memorising a definition.

![A scenario question about a hospital medication form, with its model answer and five marking points](/blog/exam-simulator-scenario.webp)

Each scenario essay comes with a model answer and a list of marking points, worth one mark each. I can also set a mock made only of scenario questions, which gets more time per question.

## It reads the questions and answers aloud

This is the part that lets me revise away from the screen. I press play, and the simulator reads a question, pauses, then reads the full model answer that explains it. Each pair plays three times by default before the next one starts.

![The essay bank, with playback controls above a question and its model answer](/blog/exam-simulator-essays.webp)

I can change the speed, the voice and the number of repeats, or start from any question. Hiding the answer text turns it into a spoken quiz: I hear the question, answer in my head, then listen for what I missed. The topic notes can be read aloud too, from definition to strengths and weaknesses.

It uses the speech feature already built into the browser, so there are no audio files to record or host. Long passages are the risk, because speech can stall partway through. The fix is to read one sentence at a time, with a time limit on each. If the browser never reports that a sentence has finished, playback moves on anyway.

## Essays needed a different approach

A computer can check option B. Judging a paragraph fairly is much harder, so the simulator doesn't pretend to. I type my answer, see it next to a model answer, and give myself a mark out of five.

The final grade is 60% objective and 40% essay.

## The score tells me what to study next

A percentage alone doesn't help much. The results page breaks the score down by study session and names every one below 60%.

![Results from a sample run: 81 percent overall, with a bar for each study session](/blog/exam-simulator-results.webp)

In practice mode, every objective question shows the right answer and a short explanation as soon as I choose. Every wrong answer also goes on a mistakes list. A question leaves that list only when I get it right, so the list becomes my revision plan.

## No server, no login

The simulator is plain HTML, CSS and JavaScript. Scores, mistakes and settings are saved in the browser. There is no account to create and no database to pay for.

The trade-off is that progress stays on one device. For a personal study tool, that was a fair price.

## What I'd take into client work

- **Copy what people already know.** An answer sheet needs no instructions, because every student has filled one in.
- **End on the next step.** "Revise session 6" is more useful than "81%".
- **Leave out what you don't need.** No server means nothing to maintain.

If you need a tool shaped around how you actually work, [tell me about it](/#contact).
