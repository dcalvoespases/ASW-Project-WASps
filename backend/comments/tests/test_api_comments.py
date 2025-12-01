# comments/test/test_api_comments.py
from django.urls import reverse
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from django.contrib.auth import get_user_model
from posts.models import Post
from comments.models import Comment

User = get_user_model()


class CommentsAPITestCase(APITestCase):
    
    def setUp(self):
        # Create test users
        self.user = User.objects.create_user(
            username='alice', 
            email='alice@example.com', 
            password='pass'
        )
        self.other = User.objects.create_user(
            username='bob', 
            email='bob@example.com', 
            password='pass'
        )

        # create a community because Post requires one
        from communities.models import Community
        self.community = Community.objects.create(name='testcommunity', owner=self.user)
        self.post = Post.objects.create(
            title='P', 
            body='B', 
            user=self.user, 
            community=self.community
        )

        # Create root comment by alice
        self.comment = Comment.objects.create(
            post=self.post, 
            user=self.user, 
            content='root'
        )

        # API client
        self.client = APIClient()

    # ================== GET /comments ==================
    def test_list_all_comments(self):
        url = reverse('api_comments_list')
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        # DRF may return a paginated response; accept both forms
        if isinstance(resp.data, dict) and 'results' in resp.data:
            results = resp.data['results']
        else:
            results = resp.data
        self.assertIsInstance(results, list)
        # Verify the created comment is in the list
        ids = [c['id'] for c in results]
        self.assertIn(self.comment.id, ids)

    # ================== POST /comments/:id ==================
    def test_reply_create(self):
        url = reverse('api_comment_reply', kwargs={'pk': self.comment.id})
        self.client.force_authenticate(self.other)
        resp = self.client.post(url, {'content': 'reply text'}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        data = resp.data
        self.assertEqual(data['parent'], self.comment.id)
        self.assertEqual(data['post'], self.post.id)
        self.assertEqual(data['content'], 'reply text')

    # ================== POST /comments/:id/upvote ==================
    def test_upvote_toggle(self):
        url = reverse('api_comment_vote', kwargs={'pk': self.comment.id, 'action': 'upvote'})
        
        # Unauthenticated request -> 401 or 403 depending on auth backend / CSRF
        resp = self.client.post(url)
        self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

        # Authenticated user upvotes
        self.client.force_authenticate(self.other)
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertIn(self.other, self.comment.upvotes.all())
        
        # Toggle off
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertNotIn(self.other, self.comment.upvotes.all())

    # ================== POST /comments/:id/downvote ==================
    def test_downvote_toggle(self):
        url = reverse('api_comment_vote', kwargs={'pk': self.comment.id, 'action': 'downvote'})
        self.client.force_authenticate(self.other)
        
        # Downvote
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertIn(self.other, self.comment.downvotes.all())
        
        # Toggle off
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertNotIn(self.other, self.comment.downvotes.all())

    # ================== POST /comments/:id/save ==================
    def test_save_toggle(self):
        url = reverse('api_comment_save', kwargs={'pk': self.comment.id})
        self.client.force_authenticate(self.other)
        
        # Save
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertIn(self.other, self.comment.saved_by.all())
        
        # Toggle off
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertNotIn(self.other, self.comment.saved_by.all())

    # ================== PUT /posts/:id/comments/:id ==================
    def test_edit_comment_via_post_nested_put(self):
        url = reverse(
            'api_post_comment_detail', 
            kwargs={'post_id': self.post.id, 'pk': self.comment.id}
        )
        
        # Other user cannot edit -> 403
        self.client.force_authenticate(self.other)
        resp = self.client.put(url, {'content': 'hacked'}, format='json')
        self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

        # Owner can edit
        self.client.force_authenticate(self.user)
        resp = self.client.put(url, {'content': 'updated'}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.comment.refresh_from_db()
        self.assertEqual(self.comment.content, 'updated')

    # ================== DELETE /comments/:id ==================
    def test_delete_comment_permissions(self):
        url = reverse('api_comment_detail', kwargs={'pk': self.comment.id})
        
        # Unauthenticated -> 401 or 403 depending on auth backend / CSRF
        resp = self.client.delete(url)
        self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

        # Other user cannot delete -> 403
        self.client.force_authenticate(self.other)
        resp = self.client.delete(url)
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

        # Owner can delete
        self.client.force_authenticate(self.user)
        resp = self.client.delete(url)
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)
        
        # Verify comment is deleted
        with self.assertRaises(Comment.DoesNotExist):
            Comment.objects.get(pk=self.comment.id)
