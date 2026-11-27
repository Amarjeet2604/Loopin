import { Inngest } from 'inngest';
import User from '../models/User.js';
import Connection from '../models/Connection.js';
import Story from '../models/Story.js';
import Message from '../models/Message.js';
import sendEmail from '../configs/nodeMailer.js';

export const inngest = new Inngest({ id: 'pingup-app' });

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

/* ---------- Clerk webhook sync ---------- */

const syncUserCreation = inngest.createFunction(
  { id: 'sync-user-from-clerk' },
  { event: 'clerk/user.created' },
  async ({ event }) => {
    const { id, first_name, last_name, email_addresses, image_url } = event.data;

    let username = email_addresses[0].email_address.split('@')[0];
    const existing = await User.findOne({ username });
    if (existing) {
      username = username + Math.floor(Math.random() * 10000);
    }

    await User.create({
      _id: id,
      email: email_addresses[0].email_address,
      full_name: `${first_name || ''} ${last_name || ''}`.trim() || username,
      profile_picture: image_url,
      username,
    });
  }
);

const syncUserUpdation = inngest.createFunction(
  { id: 'update-user-from-clerk' },
  { event: 'clerk/user.updated' },
  async ({ event }) => {
    const { id, first_name, last_name, email_addresses, image_url } = event.data;

    await User.findByIdAndUpdate(id, {
      email: email_addresses[0].email_address,
      full_name: `${first_name || ''} ${last_name || ''}`.trim(),
      profile_picture: image_url,
    });
  }
);

const syncUserDeletion = inngest.createFunction(
  { id: 'delete-user-with-clerk' },
  { event: 'clerk/user.deleted' },
  async ({ event }) => {
    await User.findByIdAndDelete(event.data.id);
  }
);

/* ---------- Connection request email + 24h reminder ---------- */

const buildConnectionMail = (connection) => {
  const from = connection.from_user_id;
  const to = connection.to_user_id;
  return {
    to: to.email,
    subject: `New Connection Request from ${from.full_name}`,
    body: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Hi ${to.full_name},</h2>
        <p>You have a new connection request from ${from.full_name} (@${from.username}).</p>
        <p>Click <a href="${FRONTEND_URL}/connections" style="color:#10b981;">here</a> to accept or reject the request.</p>
        <br/>
        <p>Thanks,<br/>PingUp - Stay Connected</p>
      </div>`,
  };
};

const sendNewConnectionRequestReminder = inngest.createFunction(
  { id: 'send-new-connection-request-reminder' },
  { event: 'app/connection-request' },
  async ({ event, step }) => {
    const { connectionId } = event.data;

    await step.run('send-connection-request-mail', async () => {
      const connection = await Connection.findById(connectionId).populate(
        'from_user_id to_user_id'
      );
      if (!connection) return;
      await sendEmail(buildConnectionMail(connection));
    });

    const in24Hours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await step.sleepUntil('wait-for-24-hours', in24Hours);

    await step.run('send-connection-request-reminder', async () => {
      const connection = await Connection.findById(connectionId).populate(
        'from_user_id to_user_id'
      );
      if (!connection || connection.status === 'accepted') {
        return { message: 'Already accepted' };
      }
      await sendEmail(buildConnectionMail(connection));
      return { message: 'Reminder sent' };
    });
  }
);

/* ---------- Delete story after 24 hours ---------- */

const deleteStory = inngest.createFunction(
  { id: 'story-delete' },
  { event: 'app/story.delete' },
  async ({ event, step }) => {
    const { storyId } = event.data;
    const in24Hours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await step.sleepUntil('wait-for-24-hours', in24Hours);
    await step.run('delete-story', async () => {
      await Story.findByIdAndDelete(storyId);
      return { message: 'Story deleted' };
    });
  }
);

/* ---------- Daily unseen messages digest ---------- */

const sendNotificationOfUnseenMessages = inngest.createFunction(
  { id: 'send-unseen-messages-notification' },
  { cron: 'TZ=Asia/Kolkata 0 9 * * *' }, // every day at 9:00 AM IST
  async ({ step }) => {
    const messages = await Message.find({ seen: false }).populate('to_user_id');

    const unseenCount = {};
    messages.forEach((message) => {
      const id = message.to_user_id?._id;
      if (id) unseenCount[id] = (unseenCount[id] || 0) + 1;
    });

    for (const userId in unseenCount) {
      const user = await User.findById(userId);
      if (!user) continue;

      await step.run(`notify-${userId}`, () =>
        sendEmail({
          to: user.email,
          subject: `You have ${unseenCount[userId]} unseen messages`,
          body: `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h2>Hi ${user.full_name},</h2>
              <p>You have ${unseenCount[userId]} unseen messages.</p>
              <p>Click <a href="${FRONTEND_URL}/messages" style="color:#10b981;">here</a> to view them.</p>
              <br/>
              <p>Thanks,<br/>PingUp - Stay Connected</p>
            </div>`,
        })
      );
    }

    return { message: 'Notification sent.' };
  }
);

// Every function must be listed here so server.js can serve them.
export const functions = [
  syncUserCreation,
  syncUserUpdation,
  syncUserDeletion,
  sendNewConnectionRequestReminder,
  deleteStory,
  sendNotificationOfUnseenMessages,
];
