"use client";
import {usePart} from "@/lib/missionDraft";

import React, { useState, useCallback } from "react";
import { INITIAL_SEQUENCE_CARDS } from "@/data/scenarios";
import { SequenceCardItem } from "@/types";
import {
  CircleCheck,
  CircleX,
  RotateCcw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Trash2,
  Plus,
} from "lucide-react";

interface SequenceGameProps {
  practice?: boolean;
  situation: string;
  onCompleteStep: (score: number, mistakes: string[]) => void;
}

export const SequenceGame: React.FC<SequenceGameProps> = ({
  onCompleteStep, situation, practice,
}) => {
  const [availableCards, setAvailableCards] = usePart<SequenceCardItem[]>("availableCards",() =>
    [...INITIAL_SEQUENCE_CARDS].sort(() => Math.random() - 0.5),
  );
  const [selectedCards, setSelectedCards] = usePart<SequenceCardItem[]>("selectedCards",[]);
  const [isSubmitted, setIsSubmitted] = usePart<boolean>("isSubmitted",false);
  const [feedbackList, setFeedbackList] = usePart<
    { isCorrect: boolean; text: string }[]
  >("feedbackList",[]);
  const [hint,setHint] = useState("");
  const [score, setScore] = usePart<number>("score",0);
  const targetStepCount = INITIAL_SEQUENCE_CARDS.filter(
    (card) => card.isCorrect,
  ).length;
  const correctPositionCount = feedbackList.filter((item) => item.isCorrect).length;
  const firstIssue = feedbackList.find((item) => !item.isCorrect)?.text;

  const moveCard = (index: number, direction: -1 | 1) => {
    setSelectedCards((previous) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= previous.length) return previous;
      const next = [...previous];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const resetGame = useCallback(() => {
    const shuffled = [...INITIAL_SEQUENCE_CARDS].sort(
      () => Math.random() - 0.5,
    );
    setAvailableCards(shuffled);
    setSelectedCards([]);
    setIsSubmitted(false);
    setFeedbackList([]);
    setScore(0); setHint("");
  }, [setAvailableCards,setSelectedCards,setIsSubmitted,setFeedbackList,setScore]);

  const handleSelectCard = (card: SequenceCardItem) => {
    if (isSubmitted || selectedCards.length >= targetStepCount) return;
    if(practice && (!card.isCorrect || card.correctOrder!==selectedCards.length+1)){
      setHint(card.isCorrect ? "ยังไม่ถึงขั้นนี้ ลองเลือกใหม่อีกครั้ง" : card.feedbackIfWrong || "ลองเลือกขั้นตอนอื่น");return;
    }
    setHint(practice ? card.feedbackIfCorrect || "เลือกขั้นตอนถัดไป" : "");
    setAvailableCards((prev) => prev.filter((c) => c.id !== card.id));
    setSelectedCards((prev) => [...prev, card]);
  };

  const handleDeselectCard = (card: SequenceCardItem) => {
    if (isSubmitted) return;
    setHint("");
    setSelectedCards((prev) => prev.filter((c) => c.id !== card.id));
    setAvailableCards((prev) => [...prev, card]);
  };

  const handleSubmit = () => {
    if (selectedCards.length !== targetStepCount) return;

    let correctCount = 0;
    const feedbacks: { isCorrect: boolean; text: string }[] = [];
    const mistakes: string[] = [];

    selectedCards.forEach((card, index) => {
      const expectedOrder = index + 1;

      if (!card.isCorrect) {
        feedbacks.push({
          isCorrect: false,
          text:
            card.feedbackIfWrong || `เลือกขั้นตอนที่ไม่ถูกต้อง: ${card.title}`,
        });
        mistakes.push(`เลือกข้อห้าม: ${card.title}`);
      } else if (card.correctOrder === expectedOrder) {
        correctCount++;
        feedbacks.push({
          isCorrect: true,
          text:
            card.feedbackIfCorrect ||
            `ลำดับที่ ${expectedOrder}: ${card.title} (ถูกต้อง)`,
        });
      } else {
        feedbacks.push({
          isCorrect: false,
          text: `ลำดับที่ ${expectedOrder} ควรทบทวน: ${card.feedbackIfWrong}`,
        });
        mistakes.push(`ลำดับผิดสำหรับ: ${card.title}`);
      }
    });

    INITIAL_SEQUENCE_CARDS.filter(
      (card) =>
        card.isCorrect &&
        !selectedCards.some((selected) => selected.id === card.id),
    ).forEach((card) => {
      feedbacks.push({
        isCorrect: false,
        text: `ยังไม่ได้เลือก: ${card.title}`,
      });
    });
    const totalValidSteps = INITIAL_SEQUENCE_CARDS.filter(
      (c) => c.isCorrect,
    ).length;
    const calculatedScore = Math.round((correctCount / totalValidSteps) * 100);
    setScore(calculatedScore);
    setFeedbackList(feedbacks);
    setIsSubmitted(true);
  };

  const handleProceed = () => {
    const mistakes = feedbackList
      .filter((f) => !f.isCorrect)
      .map((f) => f.text);
    onCompleteStep(score, mistakes);
  };

  return (
    <div className="page-stack training-screen sequence-training">
      <header>
        <h1 className="page-title">{situation}</h1>
        {!practice && <p className="caption">ช่วงที่ 4 จาก 4 · เรียงตามบทเรียน รด. หลังฝึกสถานการณ์</p>}
        <p className="mt-2">{isSubmitted ? "ทบทวนผลด้านล่าง" : selectedCards.length===targetStepCount ? "พร้อมตรวจลำดับแล้ว" : selectedCards.length ? "ต่อไปคุณจะทำอะไร?" : "คุณจะทำอะไรเป็นอย่างแรก?"}</p>
        <p className="caption mt-2">เลือก {targetStepCount} จาก {INITIAL_SEQUENCE_CARDS.length} ข้อ ตามลำดับการฝึก รด.</p>
      </header>
      {practice && <p className="notice" role="status">{hint || "ฝึกแบบมีคำใบ้ เลือกทีละขั้นโดยไม่เก็บคะแนน"}</p>}
      <div className="sequence-grid">
        <details className="sequence-selection" key={isSubmitted ? "done" : selectedCards.length === targetStepCount ? "review" : "pick"} open={!isSubmitted && selectedCards.length === targetStepCount}>
          <summary aria-live="polite">{practice || isSubmitted ? "ดูลำดับ" : "ดูและแก้ลำดับ"} {selectedCards.length}/{targetStepCount}</summary>
          <section>
          <div className="flex items-center justify-between gap-3 mb-3">
            <p className="caption">{isSubmitted ? 'ตรวจแล้ว ดูผลแต่ละข้อด้านล่าง' : practice ? 'เริ่มใหม่ได้หากต้องการทบทวนอีกครั้ง' : 'ใช้ปุ่มขึ้น ลง หรือนำออก เพื่อแก้ลำดับ'}</p>
            {selectedCards.length > 0 && !isSubmitted && (
              <button className="text-button" onClick={resetGame}>
                ล้าง
              </button>
            )}
          </div>
          {selectedCards.length === 0 ? (
            <p className="caption py-6 border-y border-[var(--color-border)]">
              ยังไม่ได้เลือกขั้นตอน เลือกจากตัวเลือกการปฏิบัติ
            </p>
          ) : (
            <ol className="sequence-list">
              {selectedCards.map((card, index) => (
                <li key={card.id} className="sequence-item">
                  <div className="sequence-item-header">
                    <span className="caption pt-1">{index + 1}.</span>
                    <div className="flex-1">
                      <p className="font-semibold">{card.title}</p>
                      {isSubmitted && <p className="caption mt-1">{card.subtitle}</p>}
                    </div>
                    {isSubmitted &&
                      (card.isCorrect && card.correctOrder === index + 1 ? (
                        <CircleCheck
                          aria-label="ถูกต้อง"
                          size={20}
                          className="shrink-0 text-[var(--color-success)]"
                        />
                      ) : (
                        <CircleX
                          aria-label="ควรทบทวน"
                          size={20}
                          className="shrink-0 text-[var(--color-error)]"
                        />
                      ))}
                  </div>
                  {!isSubmitted && !practice && (
                    <div className="sequence-controls">
                      <button
                        className="icon-button"
                        aria-label={`เลื่อน ${card.title} ขึ้น`}
                        disabled={index === 0}
                        onClick={() => moveCard(index, -1)}
                      >
                        <ChevronUp size={20} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`เลื่อน ${card.title} ลง`}
                        disabled={index === selectedCards.length - 1}
                        onClick={() => moveCard(index, 1)}
                      >
                        <ChevronDown size={20} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`นำ ${card.title} ออกจากลำดับ`}
                        onClick={() => handleDeselectCard(card)}
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
          </section>
        </details>
        {!isSubmitted && (
          <section>
            <h2 className="section-title">{selectedCards.length < targetStepCount ? `เลือกข้อที่ ${selectedCards.length+1}` : "เลือกครบแล้ว"}</h2>
            <div className="sequence-list">
              {selectedCards.length < targetStepCount && availableCards.map((card) => (
                <button
                  key={card.id}
                  className="answer-option"
                  disabled={selectedCards.length >= targetStepCount}
                  aria-label={`เพิ่มขั้นตอน: ${card.title}`}
                  onClick={() => handleSelectCard(card)}
                >
                  <span>
                    <span className="block font-semibold">{card.title}</span>
                  </span>
                  <Plus size={20} className="shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
      {!isSubmitted ? (
        <button
          className="primary-button sequence-submit"
          disabled={selectedCards.length !== targetStepCount}
          onClick={handleSubmit}
        >
          {selectedCards.length === targetStepCount
            ? "ตรวจคำตอบ"
            : `เลือกอีก ${targetStepCount - selectedCards.length} ขั้นตอน`}
          <ArrowRight size={20} />
        </button>
      ) : (
        <section className="section-rule">
          <div role="status" aria-live="polite">
            <p className="protocol-code">ผลการเรียงลำดับ</p>
            <h2 className="page-title">ถูก {correctPositionCount} จาก {targetStepCount} ขั้นตอน</h2>
            {firstIssue && <p className="mt-3"><strong>จุดที่ควรแก้ก่อน:</strong> {firstIssue}</p>}
          </div>
          <details className="reference-details mt-4"><summary>ดูคำอธิบายทุกขั้นตอน</summary><ul className="mt-4 space-y-4">
            {feedbackList.map((item, index) => (
              <li key={index} className="flex items-start gap-3">
                {item.isCorrect ? (
                  <CircleCheck
                    size={20}
                    className="shrink-0 mt-1 text-[var(--color-success)]"
                  />
                ) : (
                  <CircleX
                    size={20}
                    className="shrink-0 mt-1 text-[var(--color-error)]"
                  />
                )}
                <span>{item.text}</span>
              </li>
            ))}
          </ul></details>
          <div className="actions mt-6">
            <button className="secondary-button" onClick={resetGame}>
              <RotateCcw size={20} />
              ลองอีกครั้ง
            </button>
            <button className="primary-button" onClick={handleProceed}>
              {practice ? "ดูผลการทบทวน" : "ดูผลภารกิจ"}
              <ArrowRight size={20} />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
