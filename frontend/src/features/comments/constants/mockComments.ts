// src/features/comments/constants/mockComments.ts
import { Comment } from '../types';

// Autores ficticios locales
const AUTHOR_1 = { id: 1, username: 'usuario_demo_1', avatar: 'https://i.pravatar.cc/150?u=1' };
const AUTHOR_2 = { id: 2, username: 'hater_profesional', avatar: 'https://i.pravatar.cc/150?u=2' };

export const MOCK_COMMENTS: Comment[] = [
  {
    id: 1,
    post_id: 101,
    author: AUTHOR_1,
    content: "¡Excelente post! Me ha servido mucho la explicación.",
    created_at: "2025-12-10T10:00:00Z",
    upvotes: 42,
    downvotes: 2,
    replies: [
      {
        id: 2,
        post_id: 101,
        author: AUTHOR_2,
        content: "Totalmente de acuerdo, aunque el punto 3 es debatible.",
        created_at: "2025-12-10T10:30:00Z",
        upvotes: 0,
        downvotes: 1,
        replies: [
           {
            id: 3,
            post_id: 101,
            author: AUTHOR_1,
            content: "¿Por qué crees que es debatible?",
            created_at: "2025-12-10T11:00:00Z",
            upvotes: 8,
            downvotes: 5,
            replies: []
          }
        ]
      }
    ]
  },
  {
    id: 4,
    post_id: 101,
    author: AUTHOR_2,
    content: "Alguien tiene el enlace a la documentación oficial?",
    created_at: "2025-12-10T12:00:00Z",
    upvotes: 5,
    downvotes: 1,
    replies: []
  }
];
