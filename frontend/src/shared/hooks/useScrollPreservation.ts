import { useEffect, useRef } from 'react';


export const useScrollPreservation = (commentId: number) => {
  const commentRef = useRef<HTMLDivElement>(null);
  const scrollPositionRef = useRef<number>(0);

  // Guardar posición antes de cambios
  const saveScrollPosition = () => {
    scrollPositionRef.current = window.scrollY;
  };

  // Restaurar posición después de cambios
  const restoreScrollPosition = () => {
    window.scrollTo(0, scrollPositionRef.current);
  };

  // Scroll hacia este comentario específico
  const scrollToComment = () => {
    if (commentRef.current) {
      commentRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  };

  return {
    commentRef,
    saveScrollPosition,
    restoreScrollPosition,
    scrollToComment,
  };
};
