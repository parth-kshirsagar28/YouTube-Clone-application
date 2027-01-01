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

    if(!title?.trim()){
        throw new ApiError(400, "title cannot be empty")
    }
    if(!description?.trim()){
        throw new ApiError(400, "description cannot be empty")
    }

    const videoLocalPath = req.files?.videoFile?.[0]?.path 
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path

     if(!videoLocalPath){
        throw new ApiError(400, "video file is required")
     }
     if(!thumbnailLocalPath){
        throw new ApiError(400, "thumbnail file is required")
     }

     const videoFile = await uploadOnCloudinary(videoLocalPath)
     const thumbnail = await uploadOnCloudinary(thumbnailLocalPath)

     if(!videoFile){
        throw new ApiError(400, "video file is required")
     }
     if(!thumbnail){
        throw new ApiError(400, "thumbnail file is required")
     }

     const video = await Video.create(
        {
            videoFile: videoFile.url,
            thumbnail: thumbnail.url,
            title: title.trim(),
            description: description.trim(),
            duration: videoFile.duration,
            owner: req.user?._id
        }
     )

     if (!video) {
        throw new ApiError(500, "Problem occured while publishing video")
     }

     return res
            .status(201)
            .json(
                new ApiResponse(201, video, "video published successfully")
            )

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
    const { title, description } = req.body
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "invalid video id")
    }

    if(!title?.trim()){
        throw new ApiError(400, "title cannot be empty")
    }
    if(!description?.trim()){
        throw new ApiError(400, "description cannot be empty")
    }

    const newFields = {
        title: title.trim(),
        description: description.trim(),               
    }

    const oldVideoData = await Video.findOne({
        _id: videoId,
        owner: req.user?._id
    })

    if(!oldVideoData){
        throw new ApiError(404, "video not found")
    }

    const oldThumbnailUrl = oldVideoData.thumbnail


    const thumbnailLocalPath = req.file?.path

    if(thumbnailLocalPath){
        const thumbnail = await uploadOnCloudinary(thumbnailLocalPath)

        if(!thumbnail){
            throw new ApiError(400, "thumbnail file is required")
        }

        newFields.thumbnail = thumbnail.url
        
        if (oldThumbnailUrl) {
            await deleteFromCloudinary(oldThumbnailUrl)
        }
    }

    const updatedVideo = await Video.findOneAndUpdate(
        {
            _id: videoId,
            owner: req.user?._id
        },
        {
            $set: newFields
        },
        {
            new: true
        }
    )

    if (!updatedVideo) {
        throw new ApiError(404, "video not found or unauthorized")
    }

    

    return res
            .status(200)
            .json(
                new ApiResponse(200, updatedVideo, "video updated successfully")
            )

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