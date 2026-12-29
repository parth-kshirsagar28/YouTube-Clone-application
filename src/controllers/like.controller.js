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
    const {commentId} = req.params
    //TODO: toggle like on comment

})

const toggleTweetLike = asyncHandler(async (req, res) => {
    const {tweetId} = req.params
    //TODO: toggle like on tweet
}
)

const getLikedVideos = asyncHandler(async (req, res) => {
    //TODO: get all liked videos
})

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}