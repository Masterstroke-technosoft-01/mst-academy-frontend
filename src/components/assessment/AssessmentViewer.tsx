"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock, Award, ShieldAlert, Monitor, EyeOff, Lock, AlertTriangle, BatteryCharging, Wifi, Video, VideoOff, Copy } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useProctoring } from "@/hooks/useProctoring";
import { getModule } from "@/lib/curriculum";

interface Question {
  questionNumber: number;
  type: string;
  marks: number;
  difficulty: string;
  questionText: string;
  options?: Array<{ label: string; text: string }>;
  correctAnswer?: string;
  explanation?: string;
  statement?: string;
  instructions?: {
    requirements?: string[];
    submission_checklist?: string[];
    evaluation_rubric?: Record<string, string>;
    expected_learning_outcomes?: string[];
  };
}

interface Assessment {
  _id?: any;
  submoduleId: string;
  setNumber?: number;
  title: string;
  estimatedTime: number;
  totalMarks: number;
  questions: Question[];
}

interface AssessmentViewerProps {
  assessment: Assessment;
  moduleId: number;
  slug: string;
}

export default function AssessmentViewer({
  assessment,
  moduleId,
  slug,
}: AssessmentViewerProps) {
  const { user } = useAuth();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [justifications, setJustifications] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [dbUserId, setDbUserId] = useState<string>("");
  const [fullscreenBypassed, setFullscreenBypassed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(true);
  const [cameraPermission, setCameraPermission] = useState<boolean>(false);
  const [agreed, setAgreed] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  const requestCameraAccess = async () => {
    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn("Camera mediaDevices not supported in this browser context.");
        setCameraPermission(true);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraPermission(true);
      setCameraStream(stream);
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Camera access was denied or is not available. However, you can proceed with the assessment for now.");
      setCameraPermission(true);
    }
  };

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const response = await fetch(`${baseURL}/api/me`, {
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.user) {
            setDbUserId(data.user._id || data.user.id || "");
          }
        }
      } catch (error) {
        console.error("Error fetching user profile in AssessmentViewer:", error);
      }
    };
    fetchUserProfile();
  }, []);

  useEffect(() => {
    if (assessment && assessment._id && typeof window !== "undefined") {
      localStorage.setItem("all-assignment-ids", JSON.stringify([assessment._id]));
      // localStorage.setItem("assignment-id", assessment._id);
      // localStorage.setItem("submodule-id", assessment.submoduleId);
      
      let existingList: any[] = [];
      const existingStr = localStorage.getItem("assignment-submodule-ids");
      if (existingStr) {
        try {
          const parsed = JSON.parse(existingStr);
          if (Array.isArray(parsed)) {
            if (parsed.length === 2 && !Array.isArray(parsed[0])) {
              existingList = [parsed];
            } else {
              existingList = parsed.filter((item: any) => Array.isArray(item));
            }
          }
        } catch (e) {
          console.error(e);
        }
      }
      existingList = existingList.filter((item) => item[1] !== assessment.submoduleId);
      existingList.push([assessment._id, assessment.submoduleId]);
      localStorage.setItem("assignment-submodule-ids", JSON.stringify(existingList));
    }
  }, [assessment]);


  const currentQuestion = assessment.questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === assessment.questions.length - 1;
  const isFirstQuestion = currentQuestionIndex === 0;
  const isPractical = currentQuestion?.type === "PRACTICAL";

  const { violations, warningCount, activeViolations, autoSubmitTriggered, stopProctoring, isFullscreenEnabled } = useProctoring(isPractical || showRules);
  const [lastSeenWarningCount, setLastSeenWarningCount] = useState(0);
  const [showWarningPopup, setShowWarningPopup] = useState(false);

  const isViolationLocked = !isPractical && activeViolations.size > 0;

  useEffect(() => {
    if (submitted && stopProctoring) {
      stopProctoring();
    }
  }, [submitted, stopProctoring]);

  useEffect(() => {
    if (!isPractical && warningCount > lastSeenWarningCount) {
      setShowWarningPopup(true);
      setLastSeenWarningCount(warningCount);
    }
  }, [warningCount, lastSeenWarningCount, isPractical]);

  useEffect(() => {
    if (isViolationLocked) {
      setShowWarningPopup(true);
    }
  }, [isViolationLocked]);

  useEffect(() => {
    if (isPractical) {
      setShowWarningPopup(false);
    }
  }, [isPractical]);

  const handleOptionSelect = useCallback(
    (label: string) => {
      if (!submitted) {
        setAnswers((prev) => {
          const currentAnswer = prev[currentQuestion.questionNumber] || "";
          const isMulti = (currentQuestion.questionText || currentQuestion.statement || "")
            .toLowerCase()
            .includes("select all");

          let newAnswer = "";
          if (isMulti) {
            const selectedOptions = currentAnswer ? currentAnswer.split(", ") : [];
            if (selectedOptions.includes(label)) {
              const filtered = selectedOptions.filter((opt) => opt !== label);
              newAnswer = filtered.sort().join(", ");
            } else {
              const added = [...selectedOptions, label];
              newAnswer = added.sort().join(", ");
            }
          } else {
            newAnswer = label;
          }

          return {
            ...prev,
            [currentQuestion.questionNumber]: newAnswer,
          };
        });
      }
    },
    [currentQuestion, submitted]
  );

  const handleNext = useCallback(() => {
    if (currentQuestionIndex < assessment.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  }, [currentQuestionIndex, assessment.questions.length]);

  const handlePrevious = useCallback(() => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  }, [currentQuestionIndex]);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL;
    const formattedAnswers = assessment.questions.map((q, idx) => {
      const isTrueFalseWithJustification = q.type === "TRUE_FALSE_WITH_JUSTIFICATION" || q.type === "true_false_justification";
      const isTrueFalseOnly = q.type === "TRUE_FALSE" || q.type === "true_false";
      const answerVal = answers[q.questionNumber];
      if (isTrueFalseWithJustification) {
        return {
          questionNumber: q.questionNumber,
          questionType: q.type,
          selectedAnswer: answerVal === "True" ? true : answerVal === "False" ? false : "",
          justification: justifications[q.questionNumber] || "",
        };
      } else if (isTrueFalseOnly) {
        return {
          questionNumber: q.questionNumber,
          questionType: q.type,
          selectedAnswer: answerVal === "True" ? true : answerVal === "False" ? false : "",
        };
      } else if (q.type === "MULTIPLE_MCQ") {
        return {
          questionNumber: q.questionNumber,
          questionType: q.type,
          selectedAnswer: answerVal ? answerVal.split(", ") : [],
        };
      } else {
        return {
          questionNumber: q.questionNumber,
          questionType: q.type,
          selectedAnswer: answerVal || "",
        };
      }
    });

    const payload = {
      userId: dbUserId || user?.id || "",
      assignmentId: assessment._id || "",
      submoduleId: assessment.submoduleId || "",
      totalQuestions: assessment.questions.length,
      answers: formattedAnswers,
      proctoringViolations: violations,
    };

    try {
      const response = await fetch(`${baseURL}/api/assignment-submissions`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`Response Status : ${response.status}`);
      }
      const result = await response.json();
      console.log(result)
      const submissionData = result.submission || result;
      setSubmissionResult(submissionData);

      const submissionAnswers = submissionData?.answers || [];
      const resultsForScore = submissionAnswers.length > 0 ? submissionAnswers.map((ans: any) => {
        const q: any = assessment.questions.find((quest) => quest.questionNumber === ans.questionNumber) || {};
        return {
          isCorrect: typeof ans.isCorrect === "boolean"
            ? ans.isCorrect
            : (ans.awardedMarks !== undefined ? ans.awardedMarks === (q.marks || 0) : false),
          marks: q.marks || 0,
          awardedMarks: ans.awardedMarks !== undefined ? ans.awardedMarks : (ans.isCorrect ? (q.marks || 0) : 0),
        };
      }) : assessment.questions.map((q) => {
        const answer = answers[q.questionNumber];
        const isCorrect = answer === q.correctAnswer;
        return {
          isCorrect,
          marks: q.marks,
          awardedMarks: isCorrect ? q.marks : 0,
        };
      });

      const totalEarned = submissionData?.score !== undefined ? submissionData.score : (submissionData?.partialScore !== undefined ? submissionData.partialScore : resultsForScore.reduce(
        (sum: number, r: { isCorrect: boolean; marks: number; awardedMarks?: number }) => sum + (r.awardedMarks !== undefined ? r.awardedMarks : (r.isCorrect ? r.marks : 0)),
        0
      ));
      const percentage = Math.round((totalEarned / assessment.totalMarks) * 100);
      const passed = percentage >= 70;

      if (typeof window !== "undefined") {
        localStorage.removeItem("assignment-id");
        localStorage.removeItem("all-assignment-ids");
        localStorage.removeItem("submodule-id");
        
        let existingList: any[] = [];
        const existingStr = localStorage.getItem("assignment-submodule-ids");
        if (existingStr) {
          try {
            const parsed = JSON.parse(existingStr);
            if (Array.isArray(parsed)) {
              if (parsed.length === 2 && !Array.isArray(parsed[0])) {
                existingList = [parsed];
              } else {
                existingList = parsed.filter((item: any) => Array.isArray(item));
              }
            }
          } catch (e) {
            console.error(e);
          }
        }
        existingList = existingList.filter((item) => item[1] !== assessment.submoduleId);
        if (existingList.length > 0) {
          localStorage.setItem("assignment-submodule-ids", JSON.stringify(existingList));
        } else {
          localStorage.removeItem("assignment-submodule-ids");
        }
        sessionStorage.removeItem(`assessment-endtime-${assessment._id || assessment.submoduleId}`);
      }
    } catch (error: any) {
      console.error(error?.message ?? error);
    }

    sessionStorage.setItem(
      `assessment-${moduleId}-${slug}`,
      JSON.stringify({ answers, assessment })
    );
    setSubmitted(true);
    setSubmitting(false);
  }, [answers, assessment, moduleId, slug, user, justifications, dbUserId, violations]);

  const handleSubmitRef = useRef(handleSubmit);
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  useEffect(() => {
    if (!assessment || submitted || showRules) return;

    const timerKey = `assessment-endtime-${assessment._id || assessment.submoduleId}`;
    const estimatedSeconds = (assessment.estimatedTime || 20) * 60;
    const now = Date.now();

    let endTime = sessionStorage.getItem(timerKey);
    let targetTime: number;

    if (endTime) {
      targetTime = parseInt(endTime, 10);
    } else {
      targetTime = now + estimatedSeconds * 1000;
      sessionStorage.setItem(timerKey, targetTime.toString());
    }

    let interval: any;

    const calculateTimeLeft = () => {
      const diff = Math.max(0, Math.floor((targetTime - Date.now()) / 1000));
      setTimeLeft(diff);
      if (diff <= 0) {
        if (interval) clearInterval(interval);
        if (!submitted) {
          handleSubmitRef.current();
        }
      }
    };

    calculateTimeLeft();
    interval = setInterval(calculateTimeLeft, 1000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [assessment, submitted, showRules]);

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return "--:--";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    if (!isPractical && autoSubmitTriggered && !submitted) {
      handleSubmit();
    }
  }, [autoSubmitTriggered, isPractical]);

  const isAnswered = answers[currentQuestion.questionNumber];
  const answeredCount = Object.keys(answers).length;

  if (submitting) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex justify-center items-center py-8 px-4">
        <div className="max-w-md w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-2xl flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-mst-red mb-4"></div>
          <h2 className="text-xl font-black text-[var(--text)] mb-2">Submitting Assessment</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Please wait while we evaluate your answers and generate your results...
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    const hasPractical = assessment.questions.some((q) => q.type === "PRACTICAL");

    if (hasPractical) {
      return (
        <div className="min-h-screen bg-[var(--bg)] flex justify-center items-start py-8 px-4 overflow-y-auto">
          <div className="max-w-2xl w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 text-center my-auto">
            <div className="mb-6">
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-3xl font-black text-green-500 mb-2">
                Assessment Submitted Successfully!
              </h2>
            </div>

            <div className="bg-[var(--bg-muted)] rounded-xl p-6 mb-8">
              <p className="text-[var(--text)] text-base font-medium">
                Your practical submission has been received. Our team will review your work and get back to you soon.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/learn"
                className="rounded-lg bg-mst-red px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-700 text-center inline-block min-w-[200px]"
              >
                Back to Submodule
              </Link>
            </div>
          </div>
        </div>
      );
    }

    const results: {
      qNum: number;
      answer: string;
      rawAnswer?: any;
      isCorrect: boolean;
      marks: number;
      awardedMarks?: number;
      evaluationReason?: string;
      questionType?: string;
      explanation?: string;
      correctAnswer?: any;
      options?: Array<{ label: string; text: string }>;
      questionText?: string;
    }[] = submissionResult?.answers ? submissionResult.answers.map((ans: any, idx: number) => {
      const q: any = assessment.questions.find((quest) => quest.questionNumber === ans.questionNumber) || {};
      const answerDisplay = Array.isArray(ans.selectedAnswer)
        ? ans.selectedAnswer.join(", ")
        : (ans.selectedAnswer === true ? "True" : ans.selectedAnswer === false ? "False" : (ans.selectedAnswer || ""));
      return {
        qNum: idx + 1,
        answer: answerDisplay,
        rawAnswer: ans.selectedAnswer,
        isCorrect: typeof ans.isCorrect === "boolean"
          ? ans.isCorrect
          : (ans.awardedMarks !== undefined ? ans.awardedMarks === (q.marks || 0) : false),
        marks: q.marks || 0,
        awardedMarks: ans.awardedMarks !== undefined ? ans.awardedMarks : (ans.isCorrect ? (q.marks || 0) : 0),
        evaluationReason: ans.evaluationReason,
        questionType: ans.questionType || q.type,
        explanation: ans.explanation || q.explanation,
        correctAnswer: ans.correctAnswer || q.correctAnswer,
        options: ans.options || q.options,
        questionText: ans.questionText || q.questionText || q.statement,
      };
    }) : assessment.questions.map((q, idx) => {
      const answer = answers[q.questionNumber];
      const isCorrect = answer === q.correctAnswer;
      return {
        qNum: idx + 1,
        answer: answer || "",
        rawAnswer: answer,
        isCorrect,
        marks: q.marks,
        awardedMarks: isCorrect ? q.marks : 0,
        questionType: q.type,
        explanation: q.explanation,
        correctAnswer: q.correctAnswer,
        options: q.options,
        questionText: q.questionText || q.statement,
      };
    });

    const totalEarned = submissionResult?.score !== undefined ? submissionResult.score : (submissionResult?.partialScore !== undefined ? submissionResult.partialScore : results.reduce(
      (sum: number, r: { isCorrect: boolean; marks: number; awardedMarks?: number }) => sum + (r.awardedMarks !== undefined ? r.awardedMarks : (r.isCorrect ? r.marks : 0)),
      0
    ));
    const percentage = Math.round((totalEarned / assessment.totalMarks) * 100);
    const passed = percentage >= 70;

    return (
      <div className="min-h-screen bg-[var(--bg)] flex justify-center items-start py-8 px-4 overflow-y-auto">
        <div className="max-w-2xl w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 text-center my-auto">
          <div className="mb-6">
            {passed ? (
              <>
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-3xl font-black text-green-500 mb-2">
                  Assessment Passed!
                </h2>
              </>
            ) : (
              <>
                <div className="text-6xl mb-4">⚠️</div>
                <h2 className="text-3xl font-black text-yellow-500 mb-2">
                  Assessment Not Passed
                </h2>
              </>
            )}
          </div>

          <div className="bg-[var(--bg-muted)] rounded-xl p-6 mb-8">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="text-center">
                <div className="text-4xl font-black text-mst-red">
                  {totalEarned}
                </div>
                <div className="text-sm text-[var(--text-muted)]">Marks Earned</div>
              </div>
              <div className="text-3xl text-[var(--text-muted)]">/</div>
              <div className="text-center">
                <div className="text-4xl font-black text-[var(--text-muted)]">
                  {assessment.totalMarks}
                </div>
                <div className="text-sm text-[var(--text-muted)]">
                  Total Marks
                </div>
              </div>
            </div>
            <div className="h-2 bg-[var(--bg)] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${passed ? "bg-green-500" : "bg-yellow-500"
                  }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="mt-3 text-2xl font-bold text-[var(--text)]">
              {percentage}%
            </div>
          </div>

          <div className="space-y-2 mb-8 text-left">
            {results.map((result) => {
              const isPartial = result.awardedMarks !== undefined &&
                result.awardedMarks > 0 &&
                result.awardedMarks < result.marks;

              const containerColorClass = isPartial
                ? "bg-yellow-500/10 border border-yellow-500/20"
                : result.isCorrect
                  ? "bg-green-500/10 border border-green-500/20"
                  : "bg-red-500/10 border border-red-500/20";

              const textColorClass = isPartial
                ? "text-yellow-600 dark:text-yellow-400"
                : result.isCorrect
                  ? "text-green-500"
                  : "text-red-500";

              const statusText = isPartial
                ? "✓ Partially Correct"
                : result.isCorrect
                  ? "✓ Correct"
                  : "✗ Incorrect";

              return (
                <div
                  key={result.qNum}
                  className={`flex flex-col p-4 rounded-xl space-y-3 ${containerColorClass}`}
                >
                  <div className="flex items-center justify-between w-full pb-2 border-b border-[var(--border)]/20">
                    <span className="text-sm font-bold">
                      Question {result.qNum}:{" "}
                      <span className={textColorClass}>
                        {statusText}
                      </span>
                    </span>
                    <span className={`font-bold ${textColorClass}`}>
                      {result.awardedMarks !== undefined ? result.awardedMarks : (result.isCorrect ? result.marks : 0)}/{result.marks}
                    </span>
                  </div>

                  {result.questionText && (
                    <div className="text-sm font-semibold text-[var(--text)] leading-relaxed">
                      {result.questionText}
                    </div>
                  )}

                  {result.options && result.options.length > 0 && (
                    <div className="space-y-2 mt-1">
                      {result.options.map((option) => {
                        const isCorrectOption = Array.isArray(result.correctAnswer)
                          ? result.correctAnswer.includes(option.label)
                          : option.label === result.correctAnswer;

                        const isUserSelected = Array.isArray(result.rawAnswer)
                          ? result.rawAnswer.includes(option.label)
                          : (result.answer ? result.answer.split(", ").includes(option.label) : false);

                        let optionBgClass = "bg-[var(--bg-muted)]/50 border-[var(--border)] text-[var(--text-muted)]";
                        let optionStyle: React.CSSProperties = {};
                        let textStyle: React.CSSProperties = {};
                        let badge = null;

                        if (isCorrectOption) {
                          optionBgClass = "border-2";
                          optionStyle = {
                            backgroundColor: "var(--tip-bg)",
                            borderColor: "var(--tip-border)",
                            color: "var(--tip-text)",
                            fontWeight: "600",
                          };
                          textStyle = {
                            color: "var(--tip-text)",
                          };
                          badge = (
                            <span
                              className="ml-auto text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded"
                              style={{ backgroundColor: "var(--tip-border)", color: "var(--bg)" }}
                            >
                              Correct Answer
                            </span>
                          );
                        } else if (isUserSelected) {
                          optionBgClass = "border-2";
                          optionStyle = {
                            backgroundColor: "var(--danger-bg)",
                            borderColor: "var(--danger-border)",
                            color: "var(--danger-text)",
                            fontWeight: "600",
                          };
                          textStyle = {
                            color: "var(--danger-text)",
                          };
                          badge = (
                            <span
                              className="ml-auto text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded"
                              style={{ backgroundColor: "var(--danger-border)", color: "var(--bg)" }}
                            >
                              Your Selection
                            </span>
                          );
                        }

                        return (
                          <div
                            key={option.label}
                            className={`flex items-center gap-3 p-3 rounded-lg border text-xs transition duration-150 ${optionBgClass}`}
                            style={optionStyle}
                          >
                            <span className="font-bold">{option.label}.</span>
                            <span style={textStyle}>{option.text}</span>
                            {badge}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(result.questionType === "DESCRIPTIVE" || result.questionType === "TRUE_FALSE_WITH_JUSTIFICATION" || result.questionType === "true_false_justification") && result.evaluationReason ? (
                    <div className="text-xs text-[var(--text-muted)] border-t border-[var(--border)]/20 pt-2 w-full">
                      <span className="font-semibold text-[var(--text)]">Evaluation:</span> {result.evaluationReason}
                    </div>
                  ) : (
                    result.explanation && (
                      <div className="text-xs text-[var(--text-muted)] border-t border-[var(--border)]/20 pt-2 w-full">
                        <span className="font-semibold text-[var(--text)]">Explanation:</span> {result.explanation}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <
              Link
              href="/learn"
              className="flex-1 rounded-lg border border-[var(--border)] px-4 py-3 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--bg-muted)] text-center"
            >
              Back to Submodule
            </Link>
            {passed && (
              <Link
                href="/learn"
                className="flex-1 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 text-center"
              >
                Next Module
              </Link>
            )}
            {!passed && (
              <button
                onClick={() => {
                  window.location.reload();
                }}
                className="flex-1 rounded-lg bg-mst-red px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Retake Assessment
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (showRules) {
    return (
      <div className="h-full w-full flex justify-center items-start py-8 px-4 bg-[var(--bg)] overflow-y-auto no-scrollbar">
        <style dangerouslySetInnerHTML={{
          __html: `
          .no-scrollbar::-webkit-scrollbar {
            display: none;
          }
          .no-scrollbar {
            -ms-overflow-style: none;  /* IE and Edge */
            scrollbar-width: none;  /* Firefox */
          }
        `}} />
        <div className="max-w-xl w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 shadow-2xl text-center flex flex-col items-center my-auto">

          {/* Shield Icon Header */}
          <div className="flex items-center justify-center w-20 h-20 mb-6 bg-red-50 rounded-full dark:bg-red-950/20 border border-red-100 dark:border-red-900/30">
            <ShieldAlert className="w-10 h-10 text-red-500" />
          </div>

          {/* Titles */}
          <h2 className="text-3xl font-black text-[var(--text)] tracking-tight mb-2">
            Assessment Rules
          </h2>
          <p className="text-sm text-[var(--text-muted)] font-medium mb-8">
            {assessment.title}
          </p>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-3 gap-3 w-full mb-8">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex flex-col items-center justify-center">
              <span className="text-xl sm:text-2xl font-black text-[var(--text)]">
                {assessment.questions.length}
              </span>
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase mt-1 tracking-wider">
                Questions
              </span>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex flex-col items-center justify-center">
              <span className="text-xl sm:text-2xl font-black text-[var(--text)]">
                {assessment.totalMarks}
              </span>
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase mt-1 tracking-wider">
                Total Marks
              </span>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex flex-col items-center justify-center">
              <span className="text-xl sm:text-2xl font-black text-[var(--text)]">
                {assessment.estimatedTime}m
              </span>
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase mt-1 tracking-wider">
                Time Limit
              </span>
            </div>
          </div>

          {/* Rules List */}
          <div className="w-full text-left space-y-4 mb-8">
            <div className="flex items-start gap-3">
              <Monitor className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Fullscreen mode is required throughout the assessment
              </p>
            </div>
            <div className="flex items-start gap-3">
              <EyeOff className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Tab switching is not allowed - violations are logged
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Copy className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Copy, paste, and cut are disabled
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Assessment is timed - auto-submits when time runs out
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Right-click and developer tools are blocked
              </p>
            </div>
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Camera must stay ON - cheating triggers violation
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                3 violations = assessment violated & auto-submitted
              </p>
            </div>
            <div className="flex items-start gap-3">
              <BatteryCharging className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Make sure your laptop is fully charged
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Wifi className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Must be connected to a stable internet connection
              </p>
            </div>
          </div>

          {/* Camera Access Alert Box */}
          {!cameraPermission && (
            <div className="w-full bg-[#fef7e0] dark:bg-amber-950/10 border border-[#fce8b2] dark:border-amber-900/30 rounded-2xl p-4 flex items-center justify-between gap-3 mb-4 shrink-0">
              <div className="flex items-center gap-3 text-[#b06000] dark:text-amber-400">
                <VideoOff className="w-5 h-5 shrink-0 text-[#b06000] dark:text-amber-400" />
                <span className="text-sm font-semibold text-left">
                  Camera access is required. Allow camera in your browser to continue.
                </span>
              </div>
              <AlertTriangle className="w-5 h-5 shrink-0 text-[#b06000] dark:text-amber-400" />
            </div>
          )}

          {/* Camera Button */}
          {!cameraPermission ? (
            <button
              type="button"
              onClick={requestCameraAccess}
              className="w-full py-3.5 bg-[#e6f4ea] dark:bg-emerald-950/20 border border-[#34a853] dark:border-emerald-900/30 text-[#137333] dark:text-emerald-400 font-bold rounded-2xl transition duration-150 active:scale-98 text-sm mb-6 flex items-center justify-center"
            >
              Enable camera to continue
            </button>
          ) : (
            <button
              type="button"
              onClick={requestCameraAccess}
              className="w-full py-3.5 bg-[#e6f4ea] dark:bg-emerald-950/20 border border-[#34a853] dark:border-emerald-900/30 text-[#137333] dark:text-emerald-400 font-bold rounded-2xl transition duration-150 active:scale-98 text-sm mb-6 flex items-center justify-center gap-2"
            >
              <Video className="w-4 h-4 shrink-0" />
              Camera is verified
            </button>
          )}

          {/* Agree Checkbox */}
          <label className="w-full flex items-start gap-3 border border-[var(--border)] rounded-2xl p-4 bg-[var(--surface-elevated)] cursor-pointer select-none mb-6 text-left">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-mst-red focus:ring-mst-red shrink-0"
            />
            <span className="text-xs font-semibold text-[var(--text-muted)] leading-relaxed">
              I understand and agree to follow these rules. I acknowledge that violations will be recorded and may result in automatic submission.
            </span>
          </label>

          {/* Begin Assessment Button */}
          <button
            type="button"
            disabled={!agreed || !cameraPermission}
            onClick={async () => {
              if (cameraStream) {
                cameraStream.getTracks().forEach((track) => track.stop());
                setCameraStream(null);
              }
              try {
                if (document.documentElement.requestFullscreen) {
                  await document.documentElement.requestFullscreen();
                }
              } catch (err) {
                console.warn("Fullscreen permission request failed:", err);
              }
              setShowRules(false);
            }}
            className="w-full py-3.5 bg-gradient-to-r from-mst-red to-red-600 hover:from-red-700 hover:to-red-700 disabled:from-red-300 disabled:to-red-400 disabled:opacity-50 text-white font-bold rounded-2xl transition duration-200 shadow-lg shadow-red-600/20 text-base"
          >
            Begin Assessment
          </button>
        </div>
      </div>
    );
  }

  // Block access until fullscreen is enabled (only during active assessment)
  if (!isPractical && !isFullscreenEnabled && !fullscreenBypassed) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm">
        <div className="relative w-full max-w-md p-8 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full dark:bg-red-900/30">
            <svg
              className="w-10 h-10 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>

          <h2 className="text-2xl font-black text-[var(--text)] mb-3">
            Fullscreen Required
          </h2>

          <p className="text-[var(--text-muted)] mb-6 text-sm leading-relaxed">
            This assessment requires fullscreen mode for proctoring purposes. Please enable fullscreen to continue.
          </p>

          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm font-medium">
            ⚠️ You cannot proceed without enabling fullscreen mode.
          </div>

          <button
            onClick={async () => {
              try {
                if (document.documentElement.requestFullscreen) {
                  await document.documentElement.requestFullscreen();
                } else {
                  setFullscreenBypassed(true);
                }
              } catch (err) {
                console.warn("Failed to enter fullscreen (bypassing):", err);
                setFullscreenBypassed(true);
              }
            }}
            className="w-full py-3 bg-gradient-to-r from-mst-red to-red-600 hover:from-red-700 hover:to-red-700 text-white font-bold rounded-xl transition duration-200 shadow-lg active:scale-95 shadow-red-600/20"
          >
            Enable Fullscreen
          </button>

          <p className="text-xs text-[var(--text-muted)] mt-4">
            Press F11 or use your browser's fullscreen option if the button doesn't work.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex">
      {/* Left Sidebar - Question List */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:border-r lg:border-[var(--border)] lg:bg-[var(--surface)]">
        <div className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wide">
            All Questions
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {answeredCount} of {assessment.questions.length} answered
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {assessment.questions.map((q, idx) => (
            <button
              key={q.questionNumber}
              onClick={() => setCurrentQuestionIndex(idx)}
              className={`w-full text-left p-3 rounded-lg transition text-sm ${idx === currentQuestionIndex
                ? "bg-mst-red/20 border border-mst-red text-mst-red font-semibold"
                : "border border-transparent hover:bg-[var(--bg-muted)]"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">Q{idx + 1}</span>
                <span className="text-xs">{q.marks}m</span>
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">
                {q.questionText || q.statement}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className={`text-[10px] font-semibold uppercase ${q.difficulty === "Easy" ? "text-green-500" :
                  q.difficulty === "Medium" ? "text-yellow-500" :
                    "text-red-500"
                  }`}>
                  {q.difficulty}
                </span>
                {answers[q.questionNumber] ? (
                  <span className="text-green-500 text-xs font-bold">✓</span>
                ) : (
                  <span className="text-[var(--text-muted)] text-xs">○</span>
                )}
              </div>
            </button>
          ))}
        </nav>
        <div className="border-t border-[var(--border)] p-4 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-muted)]">Progress</span>
            <span className="font-semibold text-[var(--text)]">
              {Math.round((answeredCount / assessment.questions.length) * 100)}%
            </span>
          </div>
          <div className="h-1.5 bg-[var(--bg-muted)] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-mst-red to-orange-500 transition-all"
              style={{
                width: `${(answeredCount / assessment.questions.length) * 100}%`,
              }}
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-4">
              {/* <Link
                href={`/module/${slug}`}
                className="text-sm font-medium text-mst-red hover:underline flex items-center gap-1"
              >
                <ChevronLeft size={16} />
                Back to Lesson
              </Link> */}
              <div className="flex items-center gap-4 text-sm text-[var(--text-muted)]">
                <div className="flex items-center gap-1.5 font-bold text-mst-red bg-mst-red/10 px-3 py-1 rounded-full border border-mst-red/20">
                  <Clock size={16} className="animate-pulse" />
                  <span>Time Left: {formatTime(timeLeft)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Award size={16} />
                  {assessment.totalMarks} marks
                </div>
              </div>


            </div>
            <h1 className="text-2xl font-black text-[var(--text)]">
              {assessment.title}
            </h1>
            <div className="mt-3 h-1.5 bg-[var(--bg-muted)] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-mst-red to-orange-500 transition-all"
                style={{
                  width: `${((currentQuestionIndex + 1) / assessment.questions.length) * 100}%`,
                }}
              />
            </div>
            {/* Violation Banner */}
            {!isPractical && warningCount > 0 && (
              <div className="bg-red-500/10 border-b border-red-500/30 px-4 py-2">
                <div className="max-w-4xl mx-auto text-sm text-red-500 font-medium">
                  ⚠️ Proctoring alert: {violations[0]?.message}
                </div>
              </div>
            )}
            <div className="mt-2 text-xs text-[var(--text-muted)]">
              Question {currentQuestionIndex + 1} of {assessment.questions.length}{" "}
              • Answered: {answeredCount}/{assessment.questions.length}
            </div>
          </div>
        </div>

        {/* Scrollable Question Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 mb-8">
              {/* Question Number & Difficulty */}
              <div className="flex items-start justify-between mb-4">
                <span className="inline-block rounded-lg bg-mst-red/20 px-3 py-1 text-sm font-bold text-mst-red">
                  Q{currentQuestionIndex + 1} • {currentQuestion.marks} marks •{" "}
                  {currentQuestion.difficulty}
                </span>
                {isAnswered && (
                  <span className="text-sm font-semibold text-green-500">
                    ✓ Answered
                  </span>
                )}
              </div>

              {/* Question Text */}
              {currentQuestion.type === "PRACTICAL" ? (() => {
                const rawText = (currentQuestion.questionText || currentQuestion.statement || "").trim();
                const newlineIdx = rawText.indexOf("\n");
                if (newlineIdx !== -1) {
                  const heading = rawText.slice(0, newlineIdx).trim();
                  const body = rawText.slice(newlineIdx + 1).trim();
                  return (
                    <div className="mb-6 space-y-2.5 text-left">
                      <h2 className="text-lg sm:text-xl font-bold leading-snug text-[var(--text)]">
                        {heading}
                      </h2>
                      {body && (
                        <p className="text-sm sm:text-base font-normal leading-relaxed text-[var(--text)]/90 whitespace-pre-line">
                          {body}
                        </p>
                      )}
                    </div>
                  );
                }
                return (
                  <div className="mb-6 text-left">
                    <p className="text-base sm:text-[17px] font-medium leading-relaxed text-[var(--text)]">
                      {rawText}
                    </p>
                  </div>
                );
              })() : (
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--text)] mb-6">
                  {currentQuestion.questionText || currentQuestion.statement}
                </h2>
              )}

              {currentQuestion.type === "PRACTICAL" && currentQuestion.instructions && (
                <div className="mt-4 mb-6 p-5 rounded-xl border border-[var(--border)] bg-[var(--bg-muted)]/50 space-y-6">
                  <h3 className="text-lg font-bold text-[var(--text)] border-b border-[var(--border)] pb-2 flex items-center gap-2">
                    📋 Instructions & Guidelines
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Requirements */}
                    {currentQuestion.instructions.requirements && currentQuestion.instructions.requirements.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-bold text-mst-red uppercase tracking-wider">
                          Requirements
                        </h4>
                        <ul className="list-disc pl-5 text-sm text-[var(--text-muted)] space-y-1">
                          {currentQuestion.instructions.requirements.map((req, idx) => (
                            <li key={idx}>{req}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Submission Checklist */}
                    {currentQuestion.instructions.submission_checklist && currentQuestion.instructions.submission_checklist.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-bold text-green-500 uppercase tracking-wider">
                          Submission Checklist
                        </h4>
                        <ul className="list-disc pl-5 text-sm text-[var(--text-muted)] space-y-1">
                          {currentQuestion.instructions.submission_checklist.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Expected Learning Outcomes */}
                    {currentQuestion.instructions.expected_learning_outcomes && currentQuestion.instructions.expected_learning_outcomes.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-bold text-blue-500 uppercase tracking-wider">
                          Expected Learning Outcomes
                        </h4>
                        <ul className="list-disc pl-5 text-sm text-[var(--text-muted)] space-y-1">
                          {currentQuestion.instructions.expected_learning_outcomes.map((outcome, idx) => (
                            <li key={idx}>{outcome}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Evaluation Rubric */}
                    {currentQuestion.instructions.evaluation_rubric && Object.keys(currentQuestion.instructions.evaluation_rubric).length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-bold text-yellow-500 uppercase tracking-wider">
                          Evaluation Rubric
                        </h4>
                        <div className="border border-[var(--border)] rounded-lg overflow-hidden bg-[var(--surface)] text-sm">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[var(--bg-muted)] border-b border-[var(--border)]">
                                <th className="p-2 font-semibold text-[var(--text)]">Criteria</th>
                                <th className="p-2 font-semibold text-[var(--text)] text-right">Marks</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Object.entries(currentQuestion.instructions.evaluation_rubric).map(([criteria, marks], idx) => (
                                <tr key={idx} className="border-b border-[var(--border)] last:border-b-0">
                                  <td className="p-2 text-[var(--text-muted)]">{criteria}</td>
                                  <td className="p-2 text-right font-medium text-[var(--text)]">{marks}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Options */}
              {currentQuestion.options && (() => {
                const isMulti = (currentQuestion.questionText || currentQuestion.statement || "")
                  .toLowerCase()
                  .includes("select all");
                return (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option) => {
                      const answer = answers[currentQuestion.questionNumber];
                      const isSelected = answer
                        ? (isMulti ? answer.split(", ").includes(option.label) : answer === option.label)
                        : false;
                      return (
                        <button
                          key={option.label}
                          onClick={() => handleOptionSelect(option.label)}
                          className={`w-full text-left p-4 rounded-lg border-2 transition ${isSelected
                            ? "border-mst-red bg-mst-red/5"
                            : "border-[var(--border)] hover:border-mst-red/50 hover:bg-[var(--bg-muted)]"
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-5 w-5 items-center justify-center border-2 ${isMulti ? "rounded-md" : "rounded-full"
                                } ${isSelected
                                  ? "border-mst-red bg-mst-red"
                                  : "border-[var(--border)]"
                                }`}
                            >
                              {isSelected && (
                                <span className="text-xs font-bold text-white">✓</span>
                              )}
                            </div>
                            <div className="flex-1">
                              <div className="font-semibold text-sm text-[var(--text)]">
                                {option.label}
                              </div>
                              <div className="text-sm text-[var(--text-muted)]">
                                {option.text}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* True/False (with or without Justification) */}
              {(currentQuestion.type === "TRUE_FALSE" ||
                currentQuestion.type === "true_false" ||
                currentQuestion.type === "TRUE_FALSE_WITH_JUSTIFICATION" ||
                currentQuestion.type === "true_false_justification") && (
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      {["True", "False"].map((val) => (
                        <button
                          key={val}
                          onClick={() => handleOptionSelect(val)}
                          className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold transition ${answers[currentQuestion.questionNumber] === val
                            ? "border-mst-red bg-mst-red text-white"
                            : "border-[var(--border)] text-[var(--text)] hover:border-mst-red/50"
                            }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                    {(currentQuestion.type === "TRUE_FALSE_WITH_JUSTIFICATION" ||
                      currentQuestion.type === "true_false_justification") && (
                        <textarea
                          placeholder="Justify your answer..."
                          value={justifications[currentQuestion.questionNumber] || ""}
                          onChange={(e) => {
                            if (!submitted) {
                              setJustifications((prev) => ({
                                ...prev,
                                [currentQuestion.questionNumber]: e.target.value,
                              }));
                            }
                          }}
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] p-4 text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:border-mst-red focus:outline-none"
                        />
                      )}
                  </div>
                )}

              {/* Descriptive Question */}
              {(!currentQuestion.options &&
                currentQuestion.type !== "TRUE_FALSE_WITH_JUSTIFICATION" &&
                currentQuestion.type !== "true_false_justification" &&
                currentQuestion.type !== "TRUE_FALSE" &&
                currentQuestion.type !== "true_false") && (
                  <div className="space-y-4">
                    <textarea
                      placeholder="Justify your answer..."
                      value={answers[currentQuestion.questionNumber] || ""}
                      onChange={(e) => {
                        if (!submitted) {
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.questionNumber]: e.target.value,
                          }));
                        }
                      }}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] p-4 text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:border-mst-red focus:outline-none min-h-[150px]"
                    />
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Navigation - Sticky at bottom */}
        <div className="sticky bottom-0 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex gap-4">
            <button
              onClick={handlePrevious}
              disabled={isFirstQuestion}
              className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-3 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--bg-muted)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            {isLastQuestion ? (
              <button
                onClick={handleSubmit}
                disabled={answeredCount === 0}
                className="ml-auto rounded-lg bg-gradient-to-r from-mst-red to-red-600 px-6 py-3 text-sm font-bold text-white transition hover:shadow-lg hover:shadow-mst-red/30 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Submit Assessment
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="ml-auto flex items-center gap-2 rounded-lg bg-mst-red px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Next
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      {showWarningPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="relative w-full max-w-md p-6 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl text-center transform scale-100 transition-all duration-300 animate-in fade-in zoom-in-95">
            {/* Warning Icon */}
            <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 bg-red-100 rounded-full dark:bg-red-900/30">
              <svg
                className="w-8 h-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            {/* Warning Alert Title */}
            <h3 className="text-xl font-extrabold text-[var(--text)] mb-3">
              Proctoring Alert
            </h3>

            {/* Warning Message Box */}
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded mb-2 text-sm text-left font-medium">
              Warning: {warningCount} proctoring violation{warningCount > 1 ? "s" : ""} detected.
            </div>

            {/* Active sustained violation notice */}
            {isViolationLocked && (
              <div className="bg-red-50 border border-red-300 text-red-600 px-4 py-2 rounded mb-6 text-sm text-left font-medium">
                {Array.from(activeViolations).map((type) => (
                  <p key={type}>
                    {
                      {
                        CAMERA_OFF: "Camera is blocked - please allow camera access to continue.",
                        CAMERA_BLACK: "Camera appears covered or dark - uncover your camera to continue.",
                        CAMERA_BLUR: "Camera feed is blurry or obstructed - fix your camera to continue.",
                        TAB_SWITCH: "You switched tabs - return focus to continue.",
                        MIC_OFF: "Microphone is blocked - please allow microphone access to continue.",
                        FULLSCREEN_EXIT: "You exited fullscreen - re-enter fullscreen to continue.",
                      }[type] ?? `Active violation: ${type}`
                    }
                  </p>
                ))}
              </div>
            )}

            {!isViolationLocked && <div className="mb-6" />}

            {/* Re-enter Fullscreen Button */}
            {activeViolations.has("FULLSCREEN_EXIT") && (
              <button
                onClick={async () => {
                  try {
                    if (document.documentElement.requestFullscreen) {
                      await document.documentElement.requestFullscreen();
                    }
                  } catch (err) {
                    console.error("Failed to re-enter fullscreen:", err);
                  }
                }}
                className="w-full mb-3 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition duration-200 shadow-lg active:scale-95 shadow-red-600/20"
              >
                Re-enter Fullscreen
              </button>
            )}

            {/* Acknowledge Button */}
            <button
              onClick={() => { if (!isViolationLocked) setShowWarningPopup(false); }}
              disabled={isViolationLocked}
              className={`w-full py-3 text-white font-bold rounded-xl transition duration-200 shadow-lg active:scale-95 ${isViolationLocked
                ? "bg-red-300 cursor-not-allowed shadow-red-200/20"
                : "bg-red-600 hover:bg-red-700 shadow-red-600/20"
                }`}
            >
              {isViolationLocked ? "Resolve violation to continue" : "I Understand"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
