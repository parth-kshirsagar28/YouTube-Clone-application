import mongoose, {isValidObjectId} from "mongoose"
import {Like} from "../models/like.model.js"
import {Video} from "../models/video.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async (req, res) => {
    //TODO: toggle like on video
    const {videoId} = req.params

    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, "invalid video id")
    }

    const isLiked = await Like.findOne({
        video: videoId,
        likedBy: req.user._id
    })

    if(isLiked){
        await Like.deleteOne(
            {
                video: videoId,
                likedBy: req.user._id
            }
        )

        return res
                .status(200)
                .json(
                    new ApiResponse(200, {}, "like removed successfully")
                )
        
    }else {
        const like = await Like.create({
        video: videoId,
        likedBy: req.user._id
        })

        return res
            .status(200)
            .json(
                new ApiResponse(200, like, "like registered successfully")
            )
    }

   
})

const toggleCommentLike = asyncHandler(async (req, res) => {
    //TODO: toggle like on comment

    const {commentId} = req.params

    if(!mongoose.Types.ObjectId.isValid(commentId)){
        throw new ApiError(400, "invalid comment id")
    }
    
    const isLiked = await Like.findOne({
        comment: commentId,
        likedBy: req.user._id
    })

    if(isLiked){
        await Like.deleteOne(
            {
                comment: commentId,
                likedBy: req.user._id
            }
        )

        return res
                .status(200)
                .json(
                    new ApiResponse(200, {}, "like removed successfully")
                )
        
    }else {
        const like = await Like.create({
        comment: commentId,
        likedBy: req.user._id
        })

        return res
            .status(200)
            .json(
                new ApiResponse(200, like, "like registered successfully")
            )
    }

   

})

const toggleTweetLike = asyncHandler(async (req, res) => {

    //TODO: toggle like on tweet

    const {tweetId} = req.params

    if(!mongoose.Types.ObjectId.isValid(tweetId)){
        throw new ApiError(400, "invalid tweet id")
    }
    
    const isLiked = await Like.findOne({
        tweet: tweetId,
        likedBy: req.user._id
    })

    if(isLiked){
        await Like.deleteOne(
            {
                tweet: tweetId,
                likedBy: req.user._id
            }
        )

        return res
                .status(200)
                .json(
                    new ApiResponse(200, {}, "like removed successfully")
                )
        
    }else {
        const like = await Like.create({
        tweet: tweetId,
        likedBy: req.user._id
        })

        return res
            .status(200)
            .json(
                new ApiResponse(200, like, "like registered successfully")
            )
    }

   
}
)

const getLikedVideos = asyncHandler(async (req, res) => {
    //TODO: get all liked videos
    const userId = req.user?._id

    const likedVideos = await Like.aggregate([
        {
            $match:{
                likedBy: userId,
                video: { $ne: null }
            }
        },
        {
            $lookup:{
                from:"videos",
                localField: "video",
                foreignField: "_id",
                as: "likedV"
            }
        },
        {
            $unwind: "$likedV"
        },
        {
            $replaceRoot: {
                newRoot: "$likedV"
            }
        }
        
    ])

    return res
            .status(200)
            .json(
                new ApiResponse(200, likedVideos, "liked videos fetched successfully")
            )
})

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}