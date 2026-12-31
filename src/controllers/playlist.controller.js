import mongoose, {isValidObjectId} from "mongoose"
import {Playlist} from "../models/playlist.model.js"
import { User } from "../models/user.model.js"
import {Video} from "../models/video.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"


const createPlaylist = asyncHandler(async (req, res) => {
    const {name, description} = req.body
    //TODO: create playlist
    if(!name?.trim()){
        throw new ApiError(400, "playlist name cannot be empty")
    }
    if(!description?.trim()){
        throw new ApiError(400, "playlist description cannot be empty")
    }

    const playlist = await Playlist.create({
        owner: req.user?._id,
        videos: [],
        name: name.trim(),
        description: description.trim()
    })

    if (!playlist) {
        throw new ApiError(500, "error while creating playlist")
    }

    return res
            .status(201)
            .json(
                new ApiResponse(201, playlist, "playlist created successfully")
            )
})

const getUserPlaylists = asyncHandler(async (req, res) => {
    const {userId} = req.params
    //TODO: get user playlists
    if(!mongoose.Types.ObjectId.isValid(userId)){
        throw new ApiError(400, "invalid user id")
    }

    if(!await User.exists({_id: userId})){
        throw new ApiError(404, "user does not exist")
    }

    const userPlaylists = await Playlist.aggregate([
        {
            $match:{
                owner: new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $sort:{
                createdAt: -1
            }
        },
        {
            $lookup:{
                from: "videos",
                localField: "videos",
                foreignField: "_id",
                as: "videos",
                pipeline:[
               {
                  $lookup:{
                     from: "users",
                     localField: "owner",
                     foreignField: "_id",
                     as: "owner",
                     pipeline:[
                        {
                           $project:{
                              username: 1,
                              fullName: 1,
                              avatar: 1
                           }
                        }
                     ]
                  }
               },
               {
                  $addFields:{
                     owner: {
                        $first: "$owner"
                     }
                  }
               }
            ]
            }
        }
    ])

    return res
            .status(200)
            .json(
                new ApiResponse(200, userPlaylists, "user playlist fetched successfully")
            )

})

const getPlaylistById = asyncHandler(async (req, res) => {
    const {playlistId} = req.params
    //TODO: get playlist by id
    if(!mongoose.Types.ObjectId.isValid(playlistId)){
        throw new ApiError(400, "invalid playlist id")
    }

    const playlist = await Playlist.aggregate([
        {
            $match:{
                _id: new mongoose.Types.ObjectId(playlistId)
            }
        },
        {
            $lookup:{
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline:[
                        {
                           $project:{
                              username: 1,
                              fullName: 1,
                              avatar: 1
                           }
                        }
                     ]
            }
        },
        {
            $addFields:{
                     owner: {
                        $first: "$owner"
                     }
                  }
        },
        {
            $lookup:{
                from: "videos",
                localField: "videos",
                foreignField: "_id",
                as: "videos",
                pipeline:[
               {
                  $lookup:{
                     from: "users",
                     localField: "owner",
                     foreignField: "_id",
                     as: "owner",
                     pipeline:[
                        {
                           $project:{
                              username: 1,
                              fullName: 1,
                              avatar: 1
                           }
                        }
                     ]
                  }
               },
               {
                  $addFields:{
                     owner: {
                        $first: "$owner"
                     }
                  }
               }
            ]
            }
        }
    ])

    if(playlist.length === 0){
    throw new ApiError(404, "playlist does not exist")
}

    return res
            .status(200)
            .json(
                new ApiResponse(200, playlist[0], "playlist fetched successfully")
            )

})

const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const {playlistId, videoId} = req.params

    if(!mongoose.Types.ObjectId.isValid(playlistId)){
        throw new ApiError(400, "invalid playlist id")
    }
    if(!await Playlist.exists({_id: playlistId})){
        throw new ApiError(404, "playlist does not exist")
    }

    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, "invalid video id")
    }
    if(!await Video.exists({_id: videoId})){
        throw new ApiError(404, "video does not exist")
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user?._id
        },
        {
            $addToSet:{
                videos: videoId
            }
        },
        {
            new: true
        }

    )

    if (!updatedPlaylist) {
        throw new ApiError(404, "unauthorized access or error while updating the playlist")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, updatedPlaylist, "playlist updated successfully")
            )
})

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const {playlistId, videoId} = req.params

    if(!mongoose.Types.ObjectId.isValid(playlistId)){
        throw new ApiError(400, "invalid playlist id")
    }
    if(!await Playlist.exists({_id: playlistId})){
        throw new ApiError(404, "playlist does not exist")
    }

    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, "invalid video id")
    }
    if(!await Video.exists({_id: videoId})){
        throw new ApiError(404, "video does not exist")
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user?._id
        },
        {
            $pull: {
                videos: videoId
            }
        },
        {
            new: true
        }

    )

    if (!updatedPlaylist) {
        throw new ApiError(404, "unauthorized access or error while updating the playlist")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, updatedPlaylist, "playlist updated successfully")
            )
})

const deletePlaylist = asyncHandler(async (req, res) => {
    const {playlistId} = req.params
    // TODO: delete playlist
    if(!mongoose.Types.ObjectId.isValid(playlistId)){
        throw new ApiError(400, "invalid playlist id")
    }
    if(!await Playlist.exists({_id: playlistId})){
        throw new ApiError(404, "playlist does not exist")
    }

    const deletedPlaylist = await Playlist.deleteOne(
        {
            _id: playlistId,
            owner: req.user?._id
        }
    )

    if (deletedPlaylist.deletedCount === 0) {
            throw new ApiError(404, "user is unauthorized or error while deleting playlist")
        }

    return res
            .status(200)
            .json(
                new ApiResponse(200, {}, "playlist deleted successfully")
            )

})

const updatePlaylist = asyncHandler(async (req, res) => {
    const {playlistId} = req.params
    const {name, description} = req.body
    //TODO: update playlist

    if(!mongoose.Types.ObjectId.isValid(playlistId)){
        throw new ApiError(400, "invalid playlist id")
    }
    if(!await Playlist.exists({_id: playlistId})){
        throw new ApiError(404, "playlist does not exist")
    }
    
    if(!name?.trim()){
        throw new ApiError(400, "playlist name cannot be empty")
    }
    if(!description?.trim()){
        throw new ApiError(400, "playlist description cannot be empty")
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user?._id
        },
        {
            $set:{
                name: name.trim(),
                description: description.trim()
            }
        },
        {
            new: true,
            runValidators: true
        }

    )

    if (!updatedPlaylist) {
        throw new ApiError(404, "unauthorized access or error while updating the playlist")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, updatedPlaylist, "playlist updated successfully")
            )

})

export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}