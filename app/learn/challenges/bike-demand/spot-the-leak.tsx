"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import styles from "./task.module.css";

const questions = [
  {
    id: "cafeteria",
    scenario: "At 08:00, a school cafeteria predicts how many lunches it will serve today.",
    prompt: "Which input would leak the answer?",
    choices: [
      {
        id: "yesterday",
        label: "Yesterday’s lunch count",
        explanation: "Yesterday’s count is already known by 08:00 today.",
      },
      {
        id: "average",
        label: "Seven-day average that includes today’s actual lunch count",
        explanation: "The average includes today’s answer. That count is only known after lunch. Now try the bike-share example below.",
      },
      {
        id: "menu",
        label: "Today’s menu, published yesterday",
        explanation: "The menu was published yesterday, so it’s known by 08:00.",
      },
    ],
    correct: "average",
  },
  {
    id: "bike-share",
    scenario: "At 20:00 today, a bike-share service predicts how many rides will happen tomorrow.",
    prompt: "Which input is available at prediction time?",
    choices: [
      {
        id: "forecast",
        label: "Tomorrow’s weather forecast, issued at 18:00 today",
        explanation: "The forecast was published before 20:00, so the service can use it.",
      },
      {
        id: "wind",
        label: "Average wind speed measured tomorrow",
        explanation: "Tomorrow’s wind is measured over the course of the day. Its average is unavailable at 20:00 today.",
      },
      {
        id: "completed",
        label: "Total rides completed tomorrow",
        explanation: "Tomorrow’s ride total is only known after tomorrow ends. It’s also the answer the model is trying to predict.",
      },
    ],
    correct: "forecast",
  },
] as const;

export default function SpotTheLeak({ lessonHref }: { lessonHref: string }) {
  const [checkedAnswers, setCheckedAnswers] = useState<Record<string, string>>({});
  const [transferUnlocked, setTransferUnlocked] = useState(false);
  const feedbackToReveal = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    feedbackToReveal.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [checkedAnswers]);

  function checkAnswer(event: FormEvent<HTMLFormElement>, question: (typeof questions)[number]) {
    event.preventDefault();
    const answer = new FormData(event.currentTarget).get("answer");
    if (typeof answer !== "string") return;
    feedbackToReveal.current = event.currentTarget.querySelector('p[role="status"]');
    setCheckedAnswers(previous => ({ ...previous, [question.id]: answer }));
    if (question.id === "cafeteria" && answer === question.correct) setTransferUnlocked(true);
  }

  return (
    <section className={styles.leakCheck} aria-labelledby="spot-the-leak">
      <h2 id="spot-the-leak">Spot the leak</h2>
      <p className={styles.leakIntro}>Two practice scenarios. About one minute. Ask what the model could know at the moment it makes a prediction.</p>
      {questions.slice(0, transferUnlocked ? 2 : 1).map(question => {
        const answer = question.choices.find(choice => choice.id === checkedAnswers[question.id]);
        const isTransfer = question.id === "bike-share";
        return (
          <form className={styles.leakQuestion} key={question.id} onSubmit={event => checkAnswer(event, question)}>
            <p id={`scenario-${question.id}`}>{question.scenario}</p>
            <fieldset aria-describedby={`scenario-${question.id}`}>
              <legend>{question.prompt}</legend>
              {question.choices.map(choice => (
                <label key={choice.id}>
                  <input type="radio" name="answer" value={choice.id} required />
                  <span>{choice.label}</span>
                </label>
              ))}
            </fieldset>
            <button className={styles.secondary} type="submit">Check</button>
            <p className={styles.leakFeedback} role="status" aria-atomic="true">
              {answer && <>
                <strong>{answer.id === question.correct ? "Correct." : "Try another option."}</strong>{" "}
                {answer.explanation}
                {isTransfer ? " A forecast is an estimate you can have in advance. A measurement tells you what actually happened." : ""}
              </>}
            </p>
            {isTransfer && answer && <Link className={styles.leakReview} href={lessonHref}>Review Model Evaluation →</Link>}
          </form>
        );
      })}
    </section>
  );
}
