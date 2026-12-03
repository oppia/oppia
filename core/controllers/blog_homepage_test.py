# Copyright 2021 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS-IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Tests for the blog homepage page."""

from __future__ import annotations

from core import feconf
from core.constants import constants
from core.domain import blog_services
from core.platform import models
from core.tests import test_utils

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import user_models

(user_models,) = models.Registry.import_models([models.Names.USER])


class BlogHomepageDataHandlerTest(test_utils.GenericTestBase):
    """Checks that the data for blog homepage is handled properly."""

    username = 'user'
    user_email = 'user@example.com'

    def setUp(self) -> None:
        """Complete the setup process for testing."""
        super().setUp()
        self.signup(self.BLOG_ADMIN_EMAIL, self.BLOG_ADMIN_USERNAME)
        self.blog_admin_id = self.get_user_id_from_email(self.BLOG_ADMIN_EMAIL)
        self.add_user_role(self.BLOG_ADMIN_USERNAME, feconf.ROLE_ID_BLOG_ADMIN)
        self.signup(self.user_email, self.username)
        blog_post = blog_services.create_new_blog_post(self.blog_admin_id)
        self.change_dict: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Bloggers<p>',
            'tags': ['Newsletter', 'Learners'],
        }
        blog_services.update_blog_post(blog_post.id, self.change_dict)
        blog_services.publish_blog_post(blog_post.id)

    def test_get_blog_homepage_data(self) -> None:
        self.login(self.user_email)
        json_response = self.get_json(
            '%s?offset=0' % (feconf.BLOG_HOMEPAGE_DATA_URL),
        )
        default_tags = constants.LIST_OF_DEFAULT_TAGS_FOR_BLOG_POST
        self.assertEqual(default_tags, json_response['list_of_default_tags'])
        self.assertEqual(
            self.BLOG_ADMIN_USERNAME,
            json_response['blog_post_summary_dicts'][0][
                'displayed_author_name'
            ],
        )
        self.assertEqual(len(json_response['blog_post_summary_dicts']), 1)
        self.assertEqual(json_response['no_of_blog_post_summaries'], 1)

        blog_post_two = blog_services.create_new_blog_post(self.blog_admin_id)
        change_dict_two: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Two',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog<p>',
            'tags': ['Newsletter', 'Learners'],
        }
        blog_services.update_blog_post(blog_post_two.id, change_dict_two)
        blog_services.publish_blog_post(blog_post_two.id)
        json_response = self.get_json(
            '%s?offset=0' % feconf.BLOG_HOMEPAGE_DATA_URL
        )
        self.assertEqual(len(json_response['blog_post_summary_dicts']), 2)
        self.assertEqual(json_response['no_of_blog_post_summaries'], 2)
        self.assertTrue(
            json_response['blog_post_summary_dicts'][0]['published_on']
            > json_response['blog_post_summary_dicts'][1]['published_on']
        )
        self.assertEqual(
            json_response['blog_post_summary_dicts'][0]['title'],
            'Sample Title Two',
        )

        json_response = self.get_json(
            '%s?offset=1' % feconf.BLOG_HOMEPAGE_DATA_URL
        )
        self.assertEqual(len(json_response['blog_post_summary_dicts']), 1)
        self.assertEqual(
            json_response['blog_post_summary_dicts'][0]['title'], 'Sample Title'
        )
        self.assertEqual(
            json_response['blog_post_summary_dicts'][0]['author_username'],
            self.BLOG_ADMIN_USERNAME,
        )
        self.assertEqual(
            json_response['blog_post_summary_dicts'][0][
                'displayed_author_name'
            ],
            self.BLOG_ADMIN_USERNAME,
        )

    def test_get_blog_homepage_data_with_invalid_offset(self) -> None:
        self.login(self.user_email)
        self.get_json(
            '%s?offset=abc' % feconf.BLOG_HOMEPAGE_DATA_URL,
            expected_status_int=400,
        )

    def test_get_blog_homepage_data_with_author_account_deleted(self) -> None:
        blog_services.update_blog_author_details(
            self.blog_admin_id, 'new author name', 'general user bio'
        )
        # Deleting user setting model.
        blog_admin_model = user_models.UserSettingsModel.get_by_id(
            self.blog_admin_id
        )
        blog_admin_model.deleted = True
        blog_admin_model.update_timestamps()
        blog_admin_model.put()

        self.login(self.user_email)
        json_response = self.get_json(
            '%s?offset=0' % (feconf.BLOG_HOMEPAGE_DATA_URL),
        )
        self.assertEqual(len(json_response['blog_post_summary_dicts']), 1)
        self.assertEqual(json_response['no_of_blog_post_summaries'], 1)
        self.assertEqual(
            json_response['blog_post_summary_dicts'][0]['author_username'],
            'author account deleted',
        )
        self.assertEqual(
            json_response['blog_post_summary_dicts'][0][
                'displayed_author_name'
            ],
            'new author name',
        )

    def test_pagination_with_deleted_author_on_later_pages(self) -> None:
        """Tests that pagination works correctly when deleted authors appear on later pages."""
        self.signup('author2@example.com', 'author2')
        author2_id = self.get_user_id_from_email('author2@example.com')
        self.add_user_role('author2', feconf.ROLE_ID_BLOG_POST_EDITOR)
        for i in range(15):
            blog_post = blog_services.create_new_blog_post(self.blog_admin_id)
            change_dict: blog_services.BlogPostChangeDict = {
                'title': f'Blog Admin Post {i}',
                'thumbnail_filename': 'thumbnail.svg',
                'content': f'<p>Content {i}</p>',
                'tags': ['Tag1'],
            }
            blog_services.update_blog_post(blog_post.id, change_dict)
            blog_services.publish_blog_post(blog_post.id)
        for i in range(15):
            blog_post = blog_services.create_new_blog_post(author2_id)
            change_dict = {
                'title': f'Author2 Post {i}',
                'thumbnail_filename': 'thumbnail.svg',
                'content': f'<p>Content {i}</p>',
                'tags': ['Tag1'],
            }
            blog_services.update_blog_post(blog_post.id, change_dict)
            blog_services.publish_blog_post(blog_post.id)
        user_models.UserSettingsModel.delete_by_id(author2_id)
        self.login(self.user_email)
        response = self.get_json('%s?offset=0' % feconf.BLOG_HOMEPAGE_DATA_URL)
        self.assertEqual(len(response['blog_post_summary_dicts']), 10)
        response = self.get_json('%s?offset=10' % feconf.BLOG_HOMEPAGE_DATA_URL)
        self.assertEqual(len(response['blog_post_summary_dicts']), 10)
        response = self.get_json('%s?offset=20' % feconf.BLOG_HOMEPAGE_DATA_URL)
        self.assertEqual(len(response['blog_post_summary_dicts']), 10)
        for post_dict in response['blog_post_summary_dicts']:
            if post_dict['author_username'] == 'author account deleted':
                self.assertEqual(
                    post_dict['displayed_author_name'], 'Blog Author'
                )

    def test_get_blog_homepage_data_with_high_offset_returns_empty_list(
        self,
    ) -> None:
        json_response = self.get_json(
            '%s?offset=10' % feconf.BLOG_HOMEPAGE_DATA_URL
        )
        self.assertEqual(json_response['blog_post_summary_dicts'], [])


class BlogPostDataHandlerTest(test_utils.GenericTestBase):
    """Checks that the data of the blog post and other data on
    BlogPostPage is properly handled."""

    username = 'user'
    user_email = 'user@example.com'

    def setUp(self) -> None:
        """Complete the setup process for testing."""
        super().setUp()
        self.signup(self.BLOG_ADMIN_EMAIL, self.BLOG_ADMIN_USERNAME)
        self.blog_admin_id = self.get_user_id_from_email(self.BLOG_ADMIN_EMAIL)
        self.add_user_role(self.BLOG_ADMIN_USERNAME, feconf.ROLE_ID_BLOG_ADMIN)
        self.signup(self.user_email, self.username)
        self.blog_post_one = blog_services.create_new_blog_post(
            self.blog_admin_id
        )
        self.change_dict: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Bloggers</p>',
            'tags': ['Newsletter', 'Learners'],
        }
        blog_services.update_blog_post(self.blog_post_one.id, self.change_dict)
        blog_services.publish_blog_post(self.blog_post_one.id)
        blog_services.update_blog_author_details(
            self.blog_admin_id, 'new author name', 'general user bio'
        )

    def test_get_post_page_data(self) -> None:
        self.login(self.user_email)
        blog_post = blog_services.get_blog_post_by_id(self.blog_post_one.id)
        json_response = self.get_json(
            '%s/%s' % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post.url_fragment),
        )
        self.assertEqual(
            'new author name',
            json_response['blog_post_dict']['displayed_author_name'],
        )
        self.assertEqual(
            self.BLOG_ADMIN_USERNAME, json_response['author_username']
        )
        self.assertEqual(
            '<p>Hello Bloggers</p>', json_response['blog_post_dict']['content']
        )
        self.assertEqual(len(json_response['summary_dicts']), 0)

        blog_post_two_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_two: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Two',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog</p>',
            'tags': ['Newsletter', 'Learners'],
        }
        blog_services.update_blog_post(blog_post_two_id, change_dict_two)
        blog_services.publish_blog_post(blog_post_two_id)
        blog_post_two = blog_services.get_blog_post_by_id(blog_post_two_id)
        json_response = self.get_json(
            '%s/%s'
            % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_two.url_fragment),
        )
        self.assertEqual(
            'new author name',
            json_response['blog_post_dict']['displayed_author_name'],
        )
        self.assertEqual(
            self.BLOG_ADMIN_USERNAME, json_response['author_username']
        )
        self.assertEqual(
            '<p>Hello Blog</p>', json_response['blog_post_dict']['content']
        )
        self.assertEqual(len(json_response['summary_dicts']), 1)

        # Deleting blog admin's user setting model.
        blog_admin_model = user_models.UserSettingsModel.get_by_id(
            self.blog_admin_id
        )
        blog_admin_model.deleted = True
        blog_admin_model.update_timestamps()
        blog_admin_model.put()
        json_response = self.get_json(
            '%s/%s'
            % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_two.url_fragment),
        )
        self.assertEqual(
            'new author name',
            json_response['blog_post_dict']['displayed_author_name'],
        )
        self.assertEqual(
            'author account deleted', json_response['author_username']
        )
        self.assertEqual(
            '<p>Hello Blog</p>', json_response['blog_post_dict']['content']
        )
        self.assertEqual(len(json_response['summary_dicts']), 1)

    def test_should_get_correct_recommendations_for_post_page(self) -> None:
        self.signup(self.BLOG_EDITOR_EMAIL, self.BLOG_EDITOR_USERNAME)
        self.add_user_role(
            self.BLOG_EDITOR_USERNAME, feconf.ROLE_ID_BLOG_POST_EDITOR
        )
        blog_editor_id = self.get_user_id_from_email(self.BLOG_EDITOR_EMAIL)
        blog_post = blog_services.get_blog_post_by_id(self.blog_post_one.id)

        blog_post_two_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_two: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Two',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog</p>',
            'tags': ['Newsletter'],
        }
        blog_services.update_blog_post(blog_post_two_id, change_dict_two)
        blog_services.publish_blog_post(blog_post_two_id)

        blog_post_three_id = blog_services.create_new_blog_post(
            blog_editor_id
        ).id
        change_dict_three: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Three',
            'thumbnail_filename': 'thumbnail_filename.svg',
            'content': '<p>Hello Blog</p>',
            'tags': ['Maths', 'English'],
        }
        blog_services.update_blog_post(blog_post_three_id, change_dict_three)
        blog_services.publish_blog_post(blog_post_three_id)
        blog_post_three = blog_services.get_blog_post_by_id(blog_post_three_id)

        blog_post_four_id = blog_services.create_new_blog_post(
            blog_editor_id
        ).id
        change_dict_four: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Four',
            'thumbnail_filename': 'thumbnail_filename.svg',
            'content': '<p>Hello Blog</p>',
            'tags': ['English'],
        }
        blog_services.update_blog_post(blog_post_four_id, change_dict_four)
        blog_services.publish_blog_post(blog_post_four_id)
        blog_post_four = blog_services.get_blog_post_by_id(blog_post_four_id)

        json_response = self.get_json(
            '%s/%s' % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post.url_fragment),
        )
        self.assertEqual(len(json_response['summary_dicts']), 2)
        self.assertEqual(
            json_response['summary_dicts'][0]['id'], blog_post_two_id
        )
        self.assertEqual(
            json_response['summary_dicts'][1]['id'], blog_post_four_id
        )

        json_response = self.get_json(
            '%s/%s'
            % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_four.url_fragment)
        )
        self.assertEqual(len(json_response['summary_dicts']), 2)
        self.assertEqual(
            json_response['summary_dicts'][0]['id'], blog_post_three_id
        )
        self.assertEqual(
            json_response['summary_dicts'][1]['id'], blog_post_two_id
        )

        json_response = self.get_json(
            '%s/%s'
            % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_three.url_fragment)
        )
        self.assertEqual(len(json_response['summary_dicts']), 2)
        self.assertEqual(
            json_response['summary_dicts'][0]['id'], blog_post_four_id
        )
        self.assertEqual(
            json_response['summary_dicts'][1]['id'], blog_post_two_id
        )

        json_response = self.get_json(
            '%s/%s'
            % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_three.url_fragment)
        )
        self.assertEqual(len(json_response['summary_dicts']), 2)
        self.assertEqual(
            json_response['summary_dicts'][0]['id'], blog_post_four_id
        )
        self.assertEqual(
            json_response['summary_dicts'][1]['id'], blog_post_two_id
        )

    def test_recommendations_when_enough_posts_match_by_tags(self) -> None:
        blog_post_one = blog_services.get_blog_post_by_id(self.blog_post_one.id)

        blog_post_two_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_two: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Two',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog Two</p>',
            'tags': ['Newsletter'],
        }
        blog_services.update_blog_post(blog_post_two_id, change_dict_two)
        blog_services.publish_blog_post(blog_post_two_id)

        blog_post_three_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_three: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Three',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog Three</p>',
            'tags': ['Newsletter'],
        }
        blog_services.update_blog_post(blog_post_three_id, change_dict_three)
        blog_services.publish_blog_post(blog_post_three_id)

        blog_post_four_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_four: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Four',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog Four</p>',
            'tags': ['Newsletter'],
        }
        blog_services.update_blog_post(blog_post_four_id, change_dict_four)
        blog_services.publish_blog_post(blog_post_four_id)

        other_summaries = [
            blog_services.get_blog_post_summary_by_id(blog_post_four_id),
            blog_services.get_blog_post_summary_by_id(blog_post_three_id),
            blog_services.get_blog_post_summary_by_id(blog_post_two_id),
        ]

        with self.swap(
            blog_services,
            'get_published_blog_post_summaries_by_tags',
            lambda _tags, _limit: list(other_summaries),
        ):
            json_response = self.get_json(
                '%s/%s'
                % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_one.url_fragment)
            )
        self.assertEqual(len(json_response['summary_dicts']), 2)
        self.assertNotIn(
            blog_post_one.id,
            [summary['id'] for summary in json_response['summary_dicts']],
        )

    def test_recommendations_when_enough_posts_match_by_author(self) -> None:
        blog_post_one = blog_services.get_blog_post_by_id(self.blog_post_one.id)

        # Create 2 newer published blog posts by the same author with different
        # tags so tag lookup returns 1 post, author lookup reaches 3 posts
        # (skipping global fallback), and blog_post_one is not in top 2.
        blog_post_two_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_two: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Two',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog Two</p>',
            'tags': ['Maths'],
        }
        blog_services.update_blog_post(blog_post_two_id, change_dict_two)
        blog_services.publish_blog_post(blog_post_two_id)

        blog_post_three_id = blog_services.create_new_blog_post(
            self.blog_admin_id
        ).id
        change_dict_three: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title Three',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Blog Three</p>',
            'tags': ['English'],
        }
        blog_services.update_blog_post(blog_post_three_id, change_dict_three)
        blog_services.publish_blog_post(blog_post_three_id)

        json_response = self.get_json(
            '%s/%s'
            % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post_one.url_fragment)
        )
        self.assertEqual(len(json_response['summary_dicts']), 2)
        self.assertItemsEqual(
            [summary['id'] for summary in json_response['summary_dicts']],
            [blog_post_two_id, blog_post_three_id],
        )

    def test_raise_exception_if_blog_post_does_not_exists(self) -> None:
        self.login(self.user_email)
        blog_post = blog_services.get_blog_post_by_id(self.blog_post_one.id)
        self.get_json(
            '%s/%s' % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post.url_fragment),
        )
        blog_services.delete_blog_post(blog_post.id)
        self.get_json(
            '%s/%s' % (feconf.BLOG_HOMEPAGE_DATA_URL, blog_post.url_fragment),
            expected_status_int=404,
        )

    def test_raise_exception_if_blog_post_url_is_invalid(self) -> None:
        self.login(self.user_email)
        # Blog post URL fragment is exceeding max character limit.
        self.get_json(
            '%s/%s'
            % (
                feconf.BLOG_HOMEPAGE_DATA_URL,
                'aa' * feconf.MAX_CHARS_IN_BLOG_POST_URL,
            ),
            expected_status_int=400,
        )
        # Blog post URL fragment fails minimum character validation.
        self.get_json(
            '%s/%s' % (feconf.BLOG_HOMEPAGE_DATA_URL, 'aa'),
            expected_status_int=400,
        )


class AuthorsPageHandlerTest(test_utils.GenericTestBase):
    """Checks that the author data and related blog summary cards are
    properly handled."""

    username = 'user'
    user_email = 'user@example.com'

    def setUp(self) -> None:
        """Complete the setup process for testing."""
        super().setUp()
        self.signup(self.BLOG_ADMIN_EMAIL, self.BLOG_ADMIN_USERNAME)
        self.blog_admin_id = self.get_user_id_from_email(self.BLOG_ADMIN_EMAIL)
        self.add_user_role(self.BLOG_ADMIN_USERNAME, feconf.ROLE_ID_BLOG_ADMIN)
        self.signup(self.user_email, self.username)
        self.blog_post = blog_services.create_new_blog_post(self.blog_admin_id)
        self.change_dict: blog_services.BlogPostChangeDict = {
            'title': 'Sample Title',
            'thumbnail_filename': 'thumbnail.svg',
            'content': '<p>Hello Bloggers</p>',
            'tags': ['Newsletter', 'Learners'],
        }
        blog_services.update_blog_post(self.blog_post.id, self.change_dict)
        blog_services.publish_blog_post(self.blog_post.id)
        blog_services.update_blog_author_details(
            self.blog_admin_id, 'new author name', 'general user bio'
        )

    def test_get_authors_page_data(self) -> None:
        self.login(self.user_email)
        json_response = self.get_json(
            '%s/%s?offset=0'
            % (
                feconf.BLOG_AUTHOR_PROFILE_PAGE_DATA_URL_PREFIX,
                self.BLOG_ADMIN_USERNAME,
            ),
        )
        self.assertEqual(
            self.BLOG_ADMIN_USERNAME,
            json_response['summary_dicts'][0]['author_username'],
        )
        self.assertEqual(
            'new author name',
            json_response['summary_dicts'][0]['displayed_author_name'],
        )
        self.assertEqual(len(json_response['summary_dicts']), 1)

        blog_services.unpublish_blog_post(self.blog_post.id)
        json_response = self.get_json(
            '%s/%s?offset=0'
            % (
                feconf.BLOG_AUTHOR_PROFILE_PAGE_DATA_URL_PREFIX,
                self.BLOG_ADMIN_USERNAME,
            ),
        )
        self.assertEqual(json_response['summary_dicts'], [])

    def test_invalid_author_username_raises_error(self) -> None:
        json_response = self.get_json(
            '%s/%s?offset=0'
            % (
                feconf.BLOG_AUTHOR_PROFILE_PAGE_DATA_URL_PREFIX,
                'Invalid_author_username',
            ),
            expected_status_int=500,
        )
        self.assertEqual(
            json_response['error'],
            'No user settings found for the given author_username: '
            'Invalid_author_username',
        )
