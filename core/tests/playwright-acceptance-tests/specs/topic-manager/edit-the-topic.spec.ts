import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {TopicManager} from '../../utilities/user/topic-manager';

const ROLES = testConstants.Roles;

test.describe.configure({mode: 'serial'});

test.describe('Topic Manager', function () {
  let curriculumAdmin: CurriculumAdmin;
  let topicManager: TopicManager;
  const topicName = 'Topic 1';

  test.beforeAll(async function ({browser}) {
    test.setTimeout(12 * 60 * 1000);

    curriculumAdmin = await UserFactory.createNewUser(
      'curriculumUser',
      'curriculum_admin@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );

    await curriculumAdmin.createTopic(topicName, 'topic-one', true);

    topicManager = await UserFactory.createNewUser(
      'topicManager',
      'topic_manager@example.com',
      browser,
      [ROLES.TOPIC_MANAGER],
      topicName
    );
  });

  test('should open topic editor and save topic draft', async function () {
    await topicManager.navigateToTopicAndSkillsDashboardPage();
    await topicManager.openTopicEditor(topicName);
    await topicManager.saveTopicDraft(topicName);
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
