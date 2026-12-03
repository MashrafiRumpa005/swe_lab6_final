import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 4000;
app.use(cors());
app.use(express.json({ limit: '80mb' }));

const MAX_ISSUE_IMAGES = 5;
const MAX_IMAGE_DATA_URL_LENGTH = 14 * 1024 * 1024; // About 10 MB before base64 encoding.
const IMAGE_DATA_URL_PATTERN = /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+$/i;

// Password helper using Node's built-in crypto (no dependency required!)
export function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function normalizeIssueImages(images) {
  if (!images) return [];
  const imageList = Array.isArray(images) ? images : [images];

  return imageList
    .filter((image) => typeof image === 'string')
    .map((image) => image.trim().replace(/\s/g, ''))
    .filter((image) => IMAGE_DATA_URL_PATTERN.test(image))
    .filter((image) => image.length <= MAX_IMAGE_DATA_URL_LENGTH)
    .slice(0, MAX_ISSUE_IMAGES);
}

function parseImageList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter((image) => typeof image === 'string' && image.length > 0);

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((image) => typeof image === 'string' && image.length > 0) : [];
    } catch {
      return value.startsWith('data:image/') ? [value] : [];
    }
  }

  return [];
}

async function checkAuth(req, res, next) {
  const userIdStr = req.headers['x-user-id'];
  if (!userIdStr) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const userId = parseInt(userIdStr);
  if (isNaN(userId)) {
    return res.status(400).json({ error: 'Invalid user ID header.' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(401).json({ error: 'User not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ error: 'Internal server error in authentication.' });
  }
}

function serializeLostFoundItem(item, viewer = null) {
  const claims = Array.isArray(item.claims) ? item.claims : [];
  const viewerOwnsItem = viewer && item.authorId === viewer.id;

  return {
    ...item,
    images: parseImageList(item.images),
    claims: viewerOwnsItem
      ? claims
      : claims.filter((claim) => viewer && claim.requesterId === viewer.id),
    claimCount: claims.length,
    viewerClaim: viewer
      ? claims.find((claim) => claim.requesterId === viewer.id) || null
      : null,
  };
}

// Service status
app.get('/api/status', (_req, res) => {
  res.json({ status: 'ok', service: 'resolve-x-backend-prisma' });
});

// Authentication endpoints
app.post('/api/auth/signup', async (req, res) => {
  const {
    full_name,
    email,
    password,
    roll,
    session,
    department,
    hall_name,
    gender,
    phone,
    profile_image,
  } = req.body;

  if (!email || !full_name || !password) {
    return res.status(400).json({ error: 'Full name, email, and password are required' });
  }

  try {
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    if (roll) {
      const existingRoll = await prisma.user.findUnique({ where: { roll } });
      if (existingRoll) {
        return res.status(400).json({ error: 'An account with this Roll number already exists.' });
      }
    }

    const newUser = await prisma.user.create({
      data: {
        full_name,
        email,
        password_hash: hashPassword(password),
        roll: roll || null,
        session: session || null,
        department: department || null,
        hall_name: hall_name || null,
        gender: gender || null,
        phone: phone || null,
        profile_image: profile_image || null,
      },
    });

    return res.json({
      message: 'Signup successful',
      user: {
        id: newUser.id,
        full_name: newUser.full_name,
        email: newUser.email,
        roll: newUser.roll,
        session: newUser.session,
        department: newUser.department,
        hall_name: newUser.hall_name,
        gender: newUser.gender,
        phone: newUser.phone,
        profile_image: newUser.profile_image,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.password_hash !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    return res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        roll: user.roll,
        session: user.session,
        department: user.department,
        hall_name: user.hall_name,
        gender: user.gender,
        phone: user.phone,
        profile_image: user.profile_image,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
});

const handleProfileUpdate = async (req, res) => {
  const userIdStr = req.headers['x-user-id'];
  if (!userIdStr) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const userId = parseInt(userIdStr, 10);
  if (isNaN(userId)) {
    return res.status(400).json({ error: 'Invalid user ID header.' });
  }

  if ('email' in req.body || 'roll' in req.body) {
    return res.status(400).json({ error: 'Email and roll cannot be changed.' });
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const sanitize = (value) => {
      if (value === null) return null;
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    };

    const nextProfileImage = sanitize(req.body.profile_image);
    if (
      nextProfileImage !== undefined &&
      nextProfileImage !== null &&
      !IMAGE_DATA_URL_PATTERN.test(nextProfileImage) &&
      !/^https?:\/\//i.test(nextProfileImage)
    ) {
      return res.status(400).json({ error: 'Invalid profile image format.' });
    }

    if (typeof nextProfileImage === 'string' && nextProfileImage.length > MAX_IMAGE_DATA_URL_LENGTH) {
      return res.status(400).json({ error: 'Profile image is too large.' });
    }

    const updateData = {};

    const nextFullName = sanitize(req.body.full_name);
    if (nextFullName !== undefined) {
      if (!nextFullName) {
        return res.status(400).json({ error: 'Full name cannot be empty.' });
      }
      updateData.full_name = nextFullName;
    }

    const optionalFields = ['session', 'department', 'hall_name', 'gender', 'phone'];
    optionalFields.forEach((field) => {
      if (field in req.body) {
        updateData[field] = sanitize(req.body[field]);
      }
    });

    if (nextProfileImage !== undefined) {
      updateData.profile_image = nextProfileImage;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    return res.json({
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        full_name: updatedUser.full_name,
        email: updatedUser.email,
        roll: updatedUser.roll,
        session: updatedUser.session,
        department: updatedUser.department,
        hall_name: updatedUser.hall_name,
        gender: updatedUser.gender,
        phone: updatedUser.phone,
        profile_image: updatedUser.profile_image,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ error: 'Unable to update profile.' });
  }
};

app.patch('/api/auth/profile', handleProfileUpdate);
app.post('/api/auth/profile', handleProfileUpdate);

// Issues endpoints
app.get('/api/issues', async (req, res) => {
  const callerId = req.headers['x-user-id'] ? parseInt(req.headers['x-user-id']) : null;

  const includeQuery = {
    author: {
      select: { full_name: true, department: true, roll: true, profile_image: true },
    },
    comments: {
      include: {
        author: {
          select: { full_name: true, profile_image: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    },
  };

  if (callerId) {
    includeQuery.reactions = {
      where: { userId: callerId }
    };
  }

  try {
    let issues;

    if (callerId) {
      issues = await prisma.issue.findMany({
        where: {
          OR: [
            { privacy: 'Public' },
            { AND: [{ privacy: 'Private' }, { authorId: callerId }] },
          ],
        },
        include: includeQuery,
        orderBy: { createdAt: 'desc' },
      });
    } else {
      issues = await prisma.issue.findMany({
        where: { privacy: 'Public' },
        include: includeQuery,
        orderBy: { createdAt: 'desc' },
      });
    }

    const issuesWithUserReaction = issues.map((issue) => {
      const userReaction = issue.reactions?.[0]?.type || null;
      const { reactions, ...rest } = issue;

      // Parse images from JSON string to array so the frontend always receives an array
      let parsedImages = [];
      if (rest.images) {
        if (Array.isArray(rest.images)) {
          parsedImages = rest.images;
        } else if (typeof rest.images === 'string') {
          try {
            const p = JSON.parse(rest.images);
            parsedImages = Array.isArray(p) ? p : [];
          } catch {
            // If it's a raw data URL string (legacy), wrap it
            if (rest.images.startsWith('data:image/')) {
              parsedImages = [rest.images];
            }
          }
        }
      }

      return {
        ...rest,
        images: parsedImages,
        userReaction,
      };
    });

    return res.json({ issues: issuesWithUserReaction });
  } catch (error) {
    console.error('Fetch issues error:', error);
    return res.status(500).json({ error: 'Unable to retrieve issues.' });
  }
});

app.post('/api/issues', checkAuth, async (req, res) => {
  const { title, category, location, description, privacy, authorId, images } = req.body;

  if (!title || !category || !location || !description) {
    return res.status(400).json({ error: 'Title, category, location, and description are required.' });
  }

  try {
    const issueImages = normalizeIssueImages(images);
    if (Array.isArray(images) && images.length > 0 && issueImages.length === 0) {
      return res.status(400).json({ error: 'Attached images could not be saved. Please use standard image files under 10 MB.' });
    }

    const newIssue = await prisma.issue.create({
      data: {
        title,
        category,
        location,
        description,
        images: JSON.stringify(issueImages),
        privacy: privacy || 'Private',
        authorId: req.user.id,
        status: 'Pending',
        likes: 0,
        dislikes: 0,
      },
      include: {
        author: {
          select: { full_name: true, department: true, roll: true, profile_image: true },
        },
      },
    });

    return res.json({
      message: 'Issue reported successfully',
      issue: {
        ...newIssue,
        comments: [],
        userReaction: null,
      }
    });
  } catch (error) {
    console.error('Create issue error:', error);
    return res.status(500).json({ error: 'Unable to register issue.' });
  }
});

// Update issue post details.
app.patch('/api/issues/:id', checkAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid issue ID.' });
  }

  const { title, category, location, description, privacy } = req.body;
  const nextTitle = typeof title === 'string' ? title.trim() : '';
  const nextCategory = typeof category === 'string' ? category.trim() : '';
  const nextLocation = typeof location === 'string' ? location.trim() : '';
  const nextDescription = typeof description === 'string' ? description.trim() : '';
  const nextPrivacy = typeof privacy === 'string' ? privacy.trim() : undefined;

  if (!nextTitle || !nextCategory || !nextLocation || !nextDescription) {
    return res.status(400).json({ error: 'Title, category, location, and description are required.' });
  }

  if (nextPrivacy !== undefined && !['Public', 'Private'].includes(nextPrivacy)) {
    return res.status(400).json({ error: 'A valid privacy option is required.' });
  }

  try {
    const issue = await prisma.issue.findUnique({
      where: { id },
      include: {
        author: true,
      },
    });

    if (!issue) {
      return res.status(404).json({ error: 'Issue not found.' });
    }

    const isOwner = issue.authorId === req.user.id;

    if (!isOwner) {
      return res.status(403).json({ error: 'You do not have permission to edit this issue.' });
    }

    const updatedIssue = await prisma.issue.update({
      where: { id },
      data: {
        title: nextTitle,
        category: nextCategory,
        location: nextLocation,
        description: nextDescription,
        ...(nextPrivacy !== undefined ? { privacy: nextPrivacy } : {}),
      },
      include: {
        author: {
          select: { full_name: true, department: true, roll: true, profile_image: true },
        },
      },
    });

    return res.json({
      message: 'Issue updated successfully.',
      issue: {
        ...updatedIssue,
        images: parseImageList(updatedIssue.images),
      },
    });
  } catch (error) {
    console.error('Update issue error:', error);
    return res.status(500).json({ error: 'Unable to update issue.' });
  }
});

// Delete issue posts.
app.delete('/api/issues/:id', checkAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid issue ID.' });
  }

  try {
    const issue = await prisma.issue.findUnique({
      where: { id },
      include: {
        author: true,
      },
    });

    if (!issue) {
      return res.status(404).json({ error: 'Issue not found.' });
    }

    const isOwner = issue.authorId === req.user.id;
    if (!isOwner) {
      return res.status(403).json({ error: 'You do not have permission to delete this issue.' });
    }

    await prisma.issue.delete({ where: { id } });

    return res.json({
      message: 'Issue deleted successfully.',
      deletedIssueId: id,
    });
  } catch (error) {
    console.error('Delete issue error:', error);
    return res.status(500).json({ error: 'Unable to delete issue.' });
  }
});

// Upvote/Downvote endpoints (Facebook-style toggles)
app.post('/api/issues/:id/like', async (req, res) => {
  const id = parseInt(req.params.id);
  const userIdStr = req.headers['x-user-id'];
  if (!userIdStr) {
    return res.status(401).json({ error: 'Authentication required to like.' });
  }
  const userId = parseInt(userIdStr);

  try {
    const existing = await prisma.issueLike.findUnique({
      where: {
        issueId_userId: { issueId: id, userId }
      }
    });

    let typeRemoved = false;

    if (existing) {
      if (existing.type === 'LIKE') {
        // Toggle off the like
        await prisma.issueLike.delete({
          where: { id: existing.id }
        });
        typeRemoved = true;
      } else {
        // Change from DISLIKE to LIKE
        await prisma.issueLike.update({
          where: { id: existing.id },
          data: { type: 'LIKE' }
        });
      }
    } else {
      // Create new LIKE
      await prisma.issueLike.create({
        data: {
          issueId: id,
          userId,
          type: 'LIKE'
        }
      });
    }

    // Recalculate counts
    const likesCount = await prisma.issueLike.count({ where: { issueId: id, type: 'LIKE' } });
    const dislikesCount = await prisma.issueLike.count({ where: { issueId: id, type: 'DISLIKE' } });

    await prisma.issue.update({
      where: { id },
      data: {
        likes: likesCount,
        dislikes: dislikesCount
      }
    });

    const userReaction = typeRemoved ? null : 'LIKE';
    return res.json({ likes: likesCount, dislikes: dislikesCount, userReaction });
  } catch (error) {
    console.error('Like error:', error);
    return res.status(500).json({ error: 'Unable to process upvote.' });
  }
});

app.post('/api/issues/:id/dislike', async (req, res) => {
  const id = parseInt(req.params.id);
  const userIdStr = req.headers['x-user-id'];
  if (!userIdStr) {
    return res.status(401).json({ error: 'Authentication required to dislike.' });
  }
  const userId = parseInt(userIdStr);

  try {
    const existing = await prisma.issueLike.findUnique({
      where: {
        issueId_userId: { issueId: id, userId }
      }
    });

    let typeRemoved = false;

    if (existing) {
      if (existing.type === 'DISLIKE') {
        // Toggle off the dislike
        await prisma.issueLike.delete({
          where: { id: existing.id }
        });
        typeRemoved = true;
      } else {
        // Change from LIKE to DISLIKE
        await prisma.issueLike.update({
          where: { id: existing.id },
          data: { type: 'DISLIKE' }
        });
      }
    } else {
      // Create new DISLIKE
      await prisma.issueLike.create({
        data: {
          issueId: id,
          userId,
          type: 'DISLIKE'
        }
      });
    }

    // Recalculate counts
    const likesCount = await prisma.issueLike.count({ where: { issueId: id, type: 'LIKE' } });
    const dislikesCount = await prisma.issueLike.count({ where: { issueId: id, type: 'DISLIKE' } });

    await prisma.issue.update({
      where: { id },
      data: {
        likes: likesCount,
        dislikes: dislikesCount
      }
    });

    const userReaction = typeRemoved ? null : 'DISLIKE';
    return res.json({ likes: likesCount, dislikes: dislikesCount, userReaction });
  } catch (error) {
    console.error('Dislike error:', error);
    return res.status(500).json({ error: 'Unable to process downvote.' });
  }
});

// Comment endpoints
app.post('/api/issues/:id/comments', async (req, res) => {
  const issueId = parseInt(req.params.id);
  const userIdStr = req.headers['x-user-id'];
  if (!userIdStr) {
    return res.status(401).json({ error: 'Authentication required to comment.' });
  }
  const userId = parseInt(userIdStr);
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Comment content cannot be empty.' });
  }

  try {
    const newComment = await prisma.comment.create({
      data: {
        content: content.trim(),
        issueId,
        authorId: userId,
      },
      include: {
        author: {
          select: { full_name: true, profile_image: true },
        },
      },
    });

    return res.json({ message: 'Comment added successfully', comment: newComment });
  } catch (error) {
    console.error('Create comment error:', error);
    return res.status(500).json({ error: 'Unable to add comment.' });
  }
});

// Lost & Found endpoints
app.get('/api/lost-found', async (req, res) => {
  const callerId = req.headers['x-user-id'] ? parseInt(req.headers['x-user-id']) : null;
  const { type = 'all', status = 'all', q = '', mine = 'false' } = req.query;

  try {
    const viewer = callerId ? await prisma.user.findUnique({ where: { id: callerId } }) : null;
    const where = {};

    if (type !== 'all') {
      where.type = type === 'Found' ? 'Found' : 'Lost';
    }

    if (mine === 'true') {
      if (!callerId) {
        return res.status(401).json({ error: 'Authentication required to view your posts.' });
      }
      where.authorId = callerId;
    } else {
      where.OR = callerId
        ? [{ status: 'Approved' }, { authorId: callerId }]
        : [{ status: 'Approved' }];
    }

    if (q && q.trim()) {
      const query = q.trim();
      const searchWhere = {
        OR: [
          { title: { contains: query } },
          { description: { contains: query } },
          { location: { contains: query } },
          { category: { contains: query } },
        ],
      };

      if (where.OR) {
        where.AND = [{ OR: where.OR }, searchWhere];
        delete where.OR;
      } else {
        where.AND = [searchWhere];
      }
    }

    const items = await prisma.lostFoundItem.findMany({
      where,
      include: {
        author: {
          select: { id: true, full_name: true, department: true, roll: true, phone: true, profile_image: true },
        },
        claims: {
          include: {
            requester: {
              select: { id: true, full_name: true, department: true, roll: true, phone: true, profile_image: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ items: items.map((item) => serializeLostFoundItem(item, viewer)) });
  } catch (error) {
    console.error('Fetch lost/found error:', error);
    return res.status(500).json({ error: 'Unable to retrieve lost and found posts.' });
  }
});

app.post('/api/lost-found', checkAuth, async (req, res) => {
  const { type, title, description, category, location, images, contactOption, contactDetail } = req.body;

  if (!['Lost', 'Found'].includes(type)) {
    return res.status(400).json({ error: 'Post type must be Lost or Found.' });
  }

  if (!title || !description || !location) {
    return res.status(400).json({ error: 'Title, description, and location are required.' });
  }

  try {
    const itemImages = normalizeIssueImages(images);
    if (Array.isArray(images) && images.length > 0 && itemImages.length === 0) {
      return res.status(400).json({ error: 'Attached image could not be saved. Please use a standard image file under 10 MB.' });
    }

    const item = await prisma.lostFoundItem.create({
      data: {
        type,
        title: title.trim(),
        description: description.trim(),
        category: category?.trim() || 'General',
        location: location.trim(),
        images: JSON.stringify(itemImages.slice(0, 1)),
        contactOption: contactOption || 'In-app claim',
        contactDetail: contactDetail?.trim() || null,
        authorId: req.user.id,
        status: 'Approved',
        resolution: 'Open',
      },
      include: {
        author: {
          select: { id: true, full_name: true, department: true, roll: true, phone: true, profile_image: true },
        },
        claims: true,
      },
    });

    return res.json({
      message: 'Lost and found post published successfully.',
      item: serializeLostFoundItem(item, req.user),
    });
  } catch (error) {
    console.error('Create lost/found error:', error);
    return res.status(500).json({ error: 'Unable to submit lost and found post.' });
  }
});

app.patch('/api/lost-found/:id/resolution', checkAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { resolution } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid lost and found post ID.' });
  }

  if (!['Open', 'Returned', 'Closed'].includes(resolution)) {
    return res.status(400).json({ error: 'A valid resolution status is required.' });
  }

  try {
    const item = await prisma.lostFoundItem.findUnique({ where: { id } });
    if (!item) {
      return res.status(404).json({ error: 'Lost and found post not found.' });
    }

    if (item.authorId !== req.user.id) {
      return res.status(403).json({ error: 'You can only update your own lost and found post.' });
    }

    const updated = await prisma.lostFoundItem.update({
      where: { id },
      data: { resolution },
      include: {
        author: {
          select: { id: true, full_name: true, department: true, roll: true, phone: true, profile_image: true },
        },
        claims: {
          include: {
            requester: {
              select: { id: true, full_name: true, department: true, roll: true, phone: true, profile_image: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    return res.json({ message: 'Post resolution updated successfully.', item: serializeLostFoundItem(updated, req.user) });
  } catch (error) {
    console.error('Resolve lost/found error:', error);
    return res.status(500).json({ error: 'Unable to update post resolution.' });
  }
});

app.post('/api/lost-found/:id/claims', checkAuth, async (req, res) => {
  const itemId = parseInt(req.params.id);
  const { message } = req.body;

  if (isNaN(itemId)) {
    return res.status(400).json({ error: 'Invalid lost and found post ID.' });
  }

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Please describe why this item belongs to you or how you can verify it.' });
  }

  try {
    const item = await prisma.lostFoundItem.findUnique({ where: { id: itemId } });
    if (!item || item.status !== 'Approved') {
      return res.status(404).json({ error: 'This post is not available for claims.' });
    }

    if (item.authorId === req.user.id) {
      return res.status(400).json({ error: 'You cannot claim your own post.' });
    }

    const existing = await prisma.lostFoundClaim.findFirst({
      where: { itemId, requesterId: req.user.id, status: { in: ['Pending', 'Accepted'] } },
    });

    if (existing) {
      return res.status(400).json({ error: 'You already have an active claim request for this post.' });
    }

    const claim = await prisma.lostFoundClaim.create({
      data: {
        itemId,
        requesterId: req.user.id,
        message: message.trim(),
        status: 'Pending',
      },
      include: {
        requester: {
          select: { id: true, full_name: true, department: true, roll: true, phone: true, profile_image: true },
        },
      },
    });

    return res.json({ message: 'Claim request submitted successfully.', claim });
  } catch (error) {
    console.error('Create lost/found claim error:', error);
    return res.status(500).json({ error: 'Unable to submit claim request.' });
  }
});

// Noticeboard endpoints
app.get('/api/noticeboard', async (req, res) => {
  // Query params for server-side filtering
  const { type, category, q, sort = 'newest', page = '1', limit = '20' } = req.query;
  const pageNum = Math.max(1, parseInt(page || '1'));
  const pageLimit = Math.min(100, Math.max(1, parseInt(limit || '20')));
  const skip = (pageNum - 1) * pageLimit;

  try {
    const where = {};

    where.category = 'Public';

    // Apply type filter if provided
    if (type && type !== 'all') {
      where.type = type;
    }

    // Apply category filter only if provided and caller allowed
    if (category && category !== 'all') {
      if (category !== 'Private') {
        where.category = category;
      }
    }

    // Apply search query (SQLite does not support mode:'insensitive', use plain contains)
    const searchFilter = q ? {
      OR: [
        { title: { contains: q } },
        { content: { contains: q } },
        { author: { contains: q } },
      ]
    } : null;

    const finalWhere = searchFilter ? { AND: [where, searchFilter] } : where;

    const orderBy = { published: sort === 'oldest' ? 'asc' : 'desc' };

    const [notices, total] = await Promise.all([
      prisma.notice.findMany({ where: finalWhere, orderBy, skip, take: pageLimit }),
      prisma.notice.count({ where: finalWhere }),
    ]);

    return res.json({ notices, total, page: pageNum, limit: pageLimit });
  } catch (error) {
    console.error('Fetch notices error:', error);
    return res.status(500).json({ error: 'Unable to retrieve notices.' });
  }
});

export { app };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(port, () => {
    console.log(`ResolveX database-driven backend listening at http://localhost:${port}`);
  });
}
