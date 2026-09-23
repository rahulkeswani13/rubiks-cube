import type { PuzzleSize } from "./cube/size";
import { LESSONS_3X3 } from "./lessons-3x3";
import { LESSONS, type Lesson } from "./lessons";

export function courseFor(size: PuzzleSize): readonly Lesson[] {
  switch (size) {
    case "2x2":
      return LESSONS;
    case "3x3":
      return LESSONS_3X3;
    default: {
      const exhaustive: never = size;
      return exhaustive;
    }
  }
}

export function findLesson(size: PuzzleSize, id: string): Lesson {
  const course = courseFor(size);
  return course.find((lesson) => lesson.id === id) ?? course[0];
}
