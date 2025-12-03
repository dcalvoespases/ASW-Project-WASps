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

    # ================== GET /comments?subscribed=true ==================
    def test_subscribed_filter_shows_only_joined_communities(self):
        # Create another community and post
        from communities.models import Community
        other_community = Community.objects.create(name='othercom', owner=self.other)
        other_post = Post.objects.create(title='Other', body='B2', user=self.other, community=other_community)
        other_comment = Comment.objects.create(post=other_post, user=self.other, content='other comment')

        # Subscribe self.user to the original community, not to other_community
        self.community.subscribers.add(self.user)

        url = reverse('api_comments_list') + '?subscribed=true'

        # Unauthenticated -> should return 401 or empty depending on view; ensure auth first
        self.client.force_authenticate(self.user)
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

        if isinstance(resp.data, dict) and 'results' in resp.data:
            results = resp.data['results']
        else:
            results = resp.data

        ids = [c['id'] for c in results]

        # The original comment (in self.community) should be present
        self.assertIn(self.comment.id, ids)
        # The comment from the other community should NOT be present
        self.assertNotIn(other_comment.id, ids)

    # ================== GET /comments?search=... ==================
    def test_search_filters_comments_by_content(self):
        # create a comment that contains a unique token
        special = Comment.objects.create(post=self.post, user=self.other, content='unique-token-xyz')
        url = reverse('api_comments_list') + '?search=unique-token-xyz'
        self.client.force_authenticate(self.user)
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        if isinstance(resp.data, dict) and 'results' in resp.data:
            results = resp.data['results']
        else:
            results = resp.data
        ids = [c['id'] for c in results]
        self.assertIn(special.id, ids)

    # ================== GET /comments?sort=... ==================
    def test_sort_newest_oldest(self):
        # create two comments in order; newest should appear first for newest
        c1 = Comment.objects.create(post=self.post, user=self.other, content='first')
        c2 = Comment.objects.create(post=self.post, user=self.other, content='second')

        url_newest = reverse('api_comments_list') + '?sort=newest'
        url_oldest = reverse('api_comments_list') + '?sort=oldest'
        self.client.force_authenticate(self.user)

        resp_new = self.client.get(url_newest)
        self.assertEqual(resp_new.status_code, status.HTTP_200_OK)
        if isinstance(resp_new.data, dict) and 'results' in resp_new.data:
            results_new = resp_new.data['results']
        else:
            results_new = resp_new.data
        self.assertGreaterEqual(len(results_new), 2)
        self.assertEqual(results_new[0]['id'], c2.id)

        resp_old = self.client.get(url_oldest)
        self.assertEqual(resp_old.status_code, status.HTTP_200_OK)
        if isinstance(resp_old.data, dict) and 'results' in resp_old.data:
            results_old = resp_old.data['results']
        else:
            results_old = resp_old.data
        self.assertGreaterEqual(len(results_old), 2)
        self.assertEqual(results_old[0]['id'], c1.id)

    def test_sort_most_commented_and_best(self):
        # create two root comments A and B
        A = Comment.objects.create(post=self.post, user=self.user, content='A')
        B = Comment.objects.create(post=self.post, user=self.user, content='B')
        # add replies to A (two replies, one nested)
        r1 = Comment.objects.create(post=self.post, user=self.other, content='r1', parent=A)
        r2 = Comment.objects.create(post=self.post, user=self.other, content='r2', parent=r1)

        # give B one upvote so best ordering can consider votes
        B.upvotes.add(self.other)

        self.client.force_authenticate(self.user)

        # most_commented should list A before B
        resp_mc = self.client.get(reverse('api_comments_list') + '?sort=most_commented')
        self.assertEqual(resp_mc.status_code, status.HTTP_200_OK)
        if isinstance(resp_mc.data, dict) and 'results' in resp_mc.data:
            results_mc = resp_mc.data['results']
        else:
            results_mc = resp_mc.data
        ids_mc = [c['id'] for c in results_mc]
        self.assertIn(A.id, ids_mc)
        self.assertIn(B.id, ids_mc)
        self.assertTrue(ids_mc.index(A.id) < ids_mc.index(B.id))

        # best should list B before A because B has an upvote
        resp_best = self.client.get(reverse('api_comments_list') + '?sort=best')
        self.assertEqual(resp_best.status_code, status.HTTP_200_OK)
        if isinstance(resp_best.data, dict) and 'results' in resp_best.data:
            results_best = resp_best.data['results']
        else:
            results_best = resp_best.data
        ids_best = [c['id'] for c in results_best]
        # ensure B appears at least before A in the list
        self.assertTrue(ids_best.index(B.id) < ids_best.index(A.id))
