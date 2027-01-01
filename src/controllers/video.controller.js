import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"


const getAllVideos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query
    //TODO: get all videos based on query, sort, pagination
})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description} = req.body
    // TODO: get video, upload to cloudinary, create video
})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: get video by id
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "invalid video id")
    }

    const video = await Video.findById(videoId)
                                        .populate("owner", "username fullName avatar")
  
    if (!video) {
        throw new ApiError(404, "video not found")
    }      
    
    return res
            .status(200)
            .json(
                new ApiResponse(200, video, "video fetched successfully")
            )
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: update video details like title, description, thumbnail

})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: delete video
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "invalid video id")
    }

    const deleteVid = await Video.deleteOne(
        {
            _id: videoId,
            owner: req.user?._id
        }
    )

    if (deleteVid.deletedCount === 0) {
        throw new ApiError(404, "user is unauthorized or error while deleting video")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, {}, "video deleted successfully")
            )

})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "invalid video id")
    }
    
    const updateIsPublished = await Video.findOneAndUpdate(
        {
            _id: videoId,
            owner: req.user?._id
        },
        [
            {
                $set:{
                    isPublished:{
                    $not: ["$isPublished"]
                    }
                }
            }
        ],
        {
            new: true
        }
    )

    if (!updateIsPublished) {
        throw new ApiError(404, "unauthorized user or video not found")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, updateIsPublished, "publishStatus updated successfully")
            )
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}