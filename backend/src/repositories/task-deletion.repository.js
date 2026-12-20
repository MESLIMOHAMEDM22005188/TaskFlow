"use strict"

async function lockTaskForUser(connection, taskId, userId) {
    const [[task]] = await connection.execute(
        "SELECT id FROM tasks WHERE id = ? AND user_id = ? FOR UPDATE",
        [taskId, userId]
    )
    return task || null
}

async function deleteTaskNotes(connection, taskId, userId) {
    await connection.execute(
        "DELETE FROM notes WHERE task_id = ? AND user_id = ?",
        [taskId, userId]
    )
}

async function detachTaskNotifications(connection, taskId, userId) {
    await connection.execute(
        "UPDATE notifications SET related_task_id = NULL WHERE related_task_id = ? AND user_id = ?",
        [taskId, userId]
    )
}

async function deleteTaskForUser(connection, taskId, userId) {
    const [result] = await connection.execute(
        "DELETE FROM tasks WHERE id = ? AND user_id = ?",
        [taskId, userId]
    )
    return result.affectedRows
}

module.exports = {
    lockTaskForUser,
    deleteTaskNotes,
    detachTaskNotifications,
    deleteTaskForUser,
}
