const express = require('express')
const app = express()
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
app.use(express.json())
const dbPath = path.join(__dirname, 'cricketMatchDetails.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is Running at http://localhost:3000')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}
initializeDBAndServer()

// Returns a list of all the players in the player table

const changeResponseFormat = eachPlayer => {
  return {
    playerId: eachPlayer.player_id,
    playerName: eachPlayer.player_name,
  }
}

app.get('/players/', async (request, response) => {
  const getAllPlayersQuery = `Select * from player_details`
  const result = await db.all(getAllPlayersQuery)
  response.send(result.map(eachPlayer => changeResponseFormat(eachPlayer)))
})

// Returns a specific player based on the player ID

app.get('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const getSpecificPlayer = `Select * from player_details where player_id = ${playerId}`
  const result = await db.get(getSpecificPlayer)
  response.send({
    playerId: result.player_id,
    playerName: result.player_name,
  })
})
module.exports = app

// Updates the details of a specific player based on the player ID

app.put('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const playerDetails = request.body
  const {playerName} = playerDetails

  const updatePlayerDetailsQuery = `Update player_details SET 
  player_name = '${playerName}'
  where player_id = ${playerId}
  `
  const result = await db.run(updatePlayerDetailsQuery)
  response.send('Player Details Updated')
})

// Returns the match details of a specific match

app.get('/matches/:matchId/', async (request, response) => {
  const {matchId} = request.params
  const specificMatchDetailsQuery = `Select * from match_details where match_id = ${matchId}`
  const result = await db.get(specificMatchDetailsQuery)
  response.send({
    matchId: result.match_id,
    match: result.match,
    year: result.year,
  })
})

// Returns a list of all the matches of a player

app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params
  const matchDetailsOfPlayerQuery = `Select * from match_details 
  natural join player_match_score 
  where player_match_score.player_id = ${playerId}`
  const result = await db.all(matchDetailsOfPlayerQuery)
  response.send(
    result.map(eachMatch => ({
      matchId: eachMatch.match_id,
      match: eachMatch.match,
      year: eachMatch.year,
    })),
  )
})

// Returns a list of players of a specific match

app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params
  const playersOfSpecificMatchQuery = `Select player_id AS playerId, player_name AS playerName 
  from player_details 
  natural join player_match_score
  where match_id = ${matchId}`
  const result = await db.all(playersOfSpecificMatchQuery)
  response.send(result)
})

// Returns the statistics of the total score, fours, sixes of a specific player based on the player ID

app.get('/players/:playerId/playerScores', async (request, response) => {
  const {playerId} = request.params
  const playerStatsQuery = `Select player_id AS playerId , player_name AS playerName ,SUM(score) AS totalScore, SUM(fours) AS totalFours, SUM(sixes) AS totalSixes
  from player_match_score natural join player_details where player_id = ${playerId}`
  const result = await db.get(playerStatsQuery)
  response.send(result)
})
