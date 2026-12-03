const User = require('../models/User');

async function getLeaderboard(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const username = req.query.username
      ? String(req.query.username).trim()
      : null;

    const topUsers = await User.find()
      .sort({score: -1, updatedAt: -1})
      .limit(limit)
      .select('username score avatarColor level')
      .lean();

    const leaderboard = topUsers.map((user, index) => ({
      id: String(user._id),
      rank: index + 1,
      name: user.username,
      score: user.score,
      avatarColor: user.avatarColor || '#FFE082',
      level: user.level,
      isYou: username
        ? user.username.toLowerCase() === username.toLowerCase()
        : false,
    }));

    let you = null;
    if (username) {
      const me = await User.findOne({
        username: new RegExp(`^${username}$`, 'i'),
      }).lean();

      if (me) {
        const betterCount = await User.countDocuments({score: {$gt: me.score}});
        you = {
          id: String(me._id),
          rank: betterCount + 1,
          name: me.username,
          score: me.score,
          avatarColor: me.avatarColor || '#FFE082',
          level: me.level,
          isYou: true,
        };

        if (!leaderboard.some(e => e.isYou)) {
          leaderboard.push(you);
        }
      }
    }

    return res.json({
      success: true,
      leaderboard,
      you,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

async function getStats(req, res) {
  try {
    const totalPlayers = await User.countDocuments();
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeToday = await User.countDocuments({
      lastPlayedAt: {$gte: dayAgo},
    });

    const completedAgg = await User.aggregate([
      {$project: {count: {$size: '$completedLevels'}}},
      {$group: {_id: null, total: {$sum: '$count'}}},
    ]);

    const rewardsAgg = await User.aggregate([
      {$group: {_id: null, total: {$sum: '$coins'}}},
    ]);

    return res.json({
      success: true,
      stats: {
        totalPlayers,
        activeToday,
        completedLevels: completedAgg[0]?.total || 0,
        totalRewards: rewardsAgg[0]?.total || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

module.exports = {
  getLeaderboard,
  getStats,
};
